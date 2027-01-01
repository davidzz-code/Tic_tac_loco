import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { loadProfile, getPlayerId } from '../profile'

// Without VITE_SERVER_URL (local development), the server runs on the same machine that served
// the page, so a phone on the same Wi-Fi reaches it too.
const SERVER_URL = import.meta.env.VITE_SERVER_URL || `http://${window.location.hostname}:3000`
// The room of the match in progress, so a reload or a dropped connection can take the seat back.
const SESSION_KEY = 'online-session'
// The server keeps a dropped player's seat for 60 s; give up a little after that.
const GIVE_UP_MS = 65_000
// How long the "Rival encontrado" screen shows before the board.
export const MATCH_INTRO_MS = 3000

// Server room-error codes -> i18n keys (falls back to the raw message).
const ROOM_ERR_KEY = { exists: 'online.err.exists', not_found: 'online.err.notFound', full: 'online.err.full', invalid: 'online.err.notFound' }

const readSession = () => {
  try {
    return JSON.parse(window.localStorage.getItem(SESSION_KEY))?.roomId ?? null
  } catch {
    return null
  }
}
const saveSession = (roomId) => window.localStorage.setItem(SESSION_KEY, JSON.stringify({ roomId }))
const clearSession = () => window.localStorage.removeItem(SESSION_KEY)

const sameMoves = (a, b) => a.every(([board, square], i) => b[i]?.[0] === board && b[i]?.[1] === square)

// Online match over Socket.io, open while `enabled`. Events reach the game through the
// latest callbacks: onStart (new match), onOpponentMove(boardIndex, squareIndex),
// onResume(moves, elapsedMs) (rebuild the board after a reload), onRematchStart,
// onMatchEnd(reason) ('left': the opponent left or never came back; 'lost': our connection did).
// status: connecting | menu | waiting | searching (random opponent) | matched (intro) | playing | reconnecting | ended.
// opponent: the rival's { name, avatar, colors } (colors is null from older clients); opponentAway: their connection dropped (they may come back).
export function useOnlineRoom(enabled, callbacks) {
  const [status, setStatus] = useState('connecting')
  const [roomId, setRoomId] = useState('')
  const [playerSymbol, setPlayerSymbol] = useState(null)
  const [opponent, setOpponent] = useState(null)
  const [opponentAway, setOpponentAway] = useState(false)
  const [message, setMessage] = useState('') // i18n key or raw text
  const [endReason, setEndReason] = useState(null) // 'left' (opponent) | 'lost' (connection)
  const [rematch, setRematch] = useState(null) // who asked for a rematch: null | 'me' | 'opponent'
  const [randomMatch, setRandomMatch] = useState(false) // paired by "Buscar rival" (no code to show)
  const socketRef = useRef(null)
  const statusRef = useRef(status)
  statusRef.current = status
  const callbacksRef = useRef(callbacks)
  callbacksRef.current = callbacks
  const movesRef = useRef([]) // moves of the current match, as this client has seen them

  useEffect(() => {
    if (!enabled) return
    setStatus(readSession() ? 'reconnecting' : 'connecting')
    setRoomId('')
    setPlayerSymbol(null)
    setOpponent(null)
    setOpponentAway(false)
    setMessage('')
    setEndReason(null)
    setRematch(null)
    setRandomMatch(false)
    movesRef.current = []
    const socket = io(SERVER_URL, { transports: ['websocket', 'polling'] })
    socketRef.current = socket
    let joined = false // this mount took part in a room (StrictMode mounts twice in dev)
    let current = { roomId: '', symbol: null }
    let giveUpTimer = null
    let introTimer = null
    const stopGiveUp = () => clearTimeout(giveUpTimer)

    const endMatch = (reason) => {
      stopGiveUp()
      clearTimeout(introTimer)
      clearSession()
      setEndReason(reason)
      setStatus('ended')
      callbacksRef.current.onMatchEnd?.(reason)
    }
    const rivalOf = (players, symbol) => {
      const rival = players?.find((p) => p.symbol !== symbol)
      return rival ? { name: rival.name, avatar: rival.avatar, colors: rival.colors ?? null } : null
    }

    socket.on('connect', () => {
      const session = readSession()
      if (session) socket.emit('rejoinRoom', { roomId: session, pid: getPlayerId() })
      else setStatus((s) => (s === 'connecting' ? 'menu' : s))
    })
    socket.on('connect_error', () => setMessage('online.connectError'))
    // Mid-match, a dropped connection keeps the seat: socket.io reconnects and we take it back.
    socket.on('disconnect', () => {
      if (statusRef.current === 'playing' || statusRef.current === 'matched') {
        clearTimeout(introTimer)
        setStatus('reconnecting')
        stopGiveUp()
        giveUpTimer = setTimeout(() => endMatch('lost'), GIVE_UP_MS)
      } else if (statusRef.current === 'waiting' || statusRef.current === 'searching') {
        setMessage('online.connectionLost')
        setStatus('menu')
      }
    })
    socket.on('roomCreated', ({ roomId, symbol }) => {
      joined = true
      setRandomMatch(false)
      current = { roomId, symbol }
      setRoomId(roomId)
      setPlayerSymbol(symbol)
      setStatus('waiting')
    })
    socket.on('roomJoined', ({ roomId, symbol }) => {
      joined = true
      setRandomMatch(false)
      current = { roomId, symbol }
      setRoomId(roomId)
      setPlayerSymbol(symbol)
    })
    const beginMatch = (players) => {
      joined = true
      movesRef.current = []
      saveSession(current.roomId)
      setOpponent(rivalOf(players, current.symbol))
      setRematch(null)
      setEndReason(null)
      setOpponentAway(false)
      setStatus('playing')
      callbacksRef.current.onStart?.()
    }
    socket.on('startGame', ({ players } = {}) => beginMatch(players))
    // Paired with a random opponent: show who it is for a moment, then the board.
    socket.on('matchFound', ({ roomId, symbol, players }) => {
      joined = true
      current = { roomId, symbol }
      saveSession(roomId)
      setRoomId(roomId)
      setPlayerSymbol(symbol)
      setOpponent(rivalOf(players, symbol))
      setMessage('')
      setRandomMatch(true)
      setStatus('matched')
      introTimer = setTimeout(() => beginMatch(players), MATCH_INTRO_MS)
    })
    // Seat taken back: catch up with what happened while we were away.
    socket.on('resume', ({ roomId, symbol, moves, players, rematch, elapsedMs = 0 }) => {
      const freshPage = !joined
      joined = true
      current = { roomId, symbol }
      stopGiveUp()
      clearTimeout(introTimer)
      saveSession(roomId)
      setRoomId(roomId)
      setPlayerSymbol(symbol)
      setOpponent(rivalOf(players, symbol))
      setOpponentAway(false)
      setRematch(rematch)
      setMessage('')
      setStatus('playing')
      const local = movesRef.current
      if (freshPage || (!sameMoves(local.slice(0, moves.length), moves) && !sameMoves(moves.slice(0, local.length), local))) {
        // Fresh page (or out of sync): rebuild the board from the server's moves.
        movesRef.current = [...moves]
        callbacksRef.current.onResume?.(moves, elapsedMs)
      } else if (moves.length > local.length) {
        // The opponent moved while we were away.
        for (const [boardIndex, squareIndex] of moves.slice(local.length)) {
          movesRef.current.push([boardIndex, squareIndex])
          callbacksRef.current.onOpponentMove?.(boardIndex, squareIndex)
        }
      } else {
        // Our own move didn't reach the server: send it again.
        for (const [boardIndex, squareIndex] of local.slice(moves.length)) socket.emit('move', { boardIndex, squareIndex })
      }
    })
    socket.on('rejoinFailed', () => {
      clearSession()
      if (movesRef.current.length > 0) endMatch('lost')
      else {
        setStatus('menu')
        setMessage('online.rejoinFailed')
      }
    })
    socket.on('opponentMove', ({ boardIndex, squareIndex }) => {
      movesRef.current.push([boardIndex, squareIndex])
      callbacksRef.current.onOpponentMove?.(boardIndex, squareIndex)
    })
    socket.on('opponentDisconnected', () => setOpponentAway(true))
    socket.on('opponentReconnected', () => setOpponentAway(false))
    socket.on('opponentWantsRematch', () => setRematch((r) => r ?? 'opponent'))
    socket.on('rematchStart', () => {
      movesRef.current = []
      setRematch(null)
      callbacksRef.current.onRematchStart?.()
    })
    socket.on('opponentLeft', () => endMatch('left'))
    socket.on('roomError', ({ code, message }) => setMessage(ROOM_ERR_KEY[code] || message || ''))

    return () => {
      stopGiveUp()
      clearTimeout(introTimer)
      // Leaving the online screen on purpose frees the room at once (a reload keeps the session).
      // StrictMode's dev-only remount happens before the socket connects, so it keeps it too.
      socketRef.current = null
      socket.removeAllListeners()
      if (joined || socket.connected) {
        clearSession()
        // Close once the server has the message (or after a moment): closing at once can overtake
        // it, and the server would take it for a dropped connection and keep the seat.
        socket.timeout(1500).emit('leaveRoom', () => socket.disconnect())
      } else {
        socket.disconnect()
      }
    }
  }, [enabled])

  const entry = (code) => {
    const { name, avatar, colors } = loadProfile()
    return { roomId: code, pid: getPlayerId(), profile: { name, avatar, colors } }
  }
  const createRoom = useCallback((code) => socketRef.current?.emit('createRoom', entry(code)), [])
  const joinRoom = useCallback((code) => socketRef.current?.emit('joinRoom', entry(code)), [])
  const findMatch = useCallback(() => {
    if (!socketRef.current?.connected) return
    setMessage('')
    setStatus('searching')
    socketRef.current.emit('findMatch', entry(''))
  }, [])
  const cancelMatch = useCallback(() => {
    socketRef.current?.emit('cancelMatch')
    setStatus((s) => (s === 'searching' ? 'menu' : s))
  }, [])
  const sendMove = useCallback((boardIndex, squareIndex) => {
    movesRef.current.push([boardIndex, squareIndex])
    socketRef.current?.emit('move', { boardIndex, squareIndex })
  }, [])
  // A rematch needs both players: ask, and the server starts it once the other agrees.
  const requestRematch = useCallback(() => {
    socketRef.current?.emit('rematchRequest')
    setRematch((r) => (r === 'opponent' ? r : 'me'))
  }, [])

  return { status, roomId, playerSymbol, opponent, opponentAway, message, endReason, rematch, randomMatch, createRoom, joinRoom, findMatch, cancelMatch, sendMove, requestRematch }
}
