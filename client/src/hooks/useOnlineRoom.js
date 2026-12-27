import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3000'

// Server room-error codes -> i18n keys (falls back to the raw message).
const ROOM_ERR_KEY = { exists: 'online.err.exists', not_found: 'online.err.notFound', full: 'online.err.full', invalid: 'online.err.notFound' }

// Online match over Socket.io, open while `enabled`. Events reach the game through the
// latest callbacks: onStart (new match), onOpponentMove(boardIndex, squareIndex),
// onRematchStart, onMatchEnd (opponent left / connection lost).
// status: connecting | menu | waiting | playing | ended.
export function useOnlineRoom(enabled, callbacks) {
  const [status, setStatus] = useState('connecting')
  const [roomId, setRoomId] = useState('')
  const [playerSymbol, setPlayerSymbol] = useState(null)
  const [message, setMessage] = useState('') // i18n key or raw text
  const [endReason, setEndReason] = useState(null) // 'left' (opponent) | 'lost' (connection)
  const [rematch, setRematch] = useState(null) // who asked for a rematch: null | 'me' | 'opponent'
  const socketRef = useRef(null)
  const statusRef = useRef(status)
  statusRef.current = status
  const callbacksRef = useRef(callbacks)
  callbacksRef.current = callbacks

  useEffect(() => {
    if (!enabled) return
    setStatus('connecting')
    setRoomId('')
    setPlayerSymbol(null)
    setMessage('')
    setEndReason(null)
    setRematch(null)
    const socket = io(SERVER_URL, { transports: ['websocket', 'polling'] })
    socketRef.current = socket
    const endMatch = (reason) => {
      setEndReason(reason)
      setStatus('ended')
      callbacksRef.current.onMatchEnd?.()
    }

    // Reconnecting must not silently throw a player out of a finished match back to the lobby.
    socket.on('connect', () => setStatus((s) => (s === 'connecting' ? 'menu' : s)))
    socket.on('connect_error', () => setMessage('online.connectError'))
    // The server closes the room when a player drops, so a lost connection ends the match.
    socket.on('disconnect', () => {
      if (statusRef.current === 'playing') endMatch('lost')
      else if (statusRef.current === 'waiting') {
        setMessage('online.connectionLost')
        setStatus('menu')
      }
    })
    socket.on('roomCreated', ({ roomId, symbol }) => {
      setRoomId(roomId)
      setPlayerSymbol(symbol)
      setStatus('waiting')
    })
    socket.on('roomJoined', ({ roomId, symbol }) => {
      setRoomId(roomId)
      setPlayerSymbol(symbol)
    })
    socket.on('startGame', () => {
      setRematch(null)
      setEndReason(null)
      setStatus('playing')
      callbacksRef.current.onStart?.()
    })
    socket.on('opponentMove', ({ boardIndex, squareIndex }) => callbacksRef.current.onOpponentMove?.(boardIndex, squareIndex))
    socket.on('opponentWantsRematch', () => setRematch((r) => r ?? 'opponent'))
    socket.on('rematchStart', () => {
      setRematch(null)
      callbacksRef.current.onRematchStart?.()
    })
    socket.on('opponentLeft', () => endMatch('left'))
    socket.on('roomError', ({ code, message }) => setMessage(ROOM_ERR_KEY[code] || message || ''))

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [enabled])

  const createRoom = useCallback((code) => socketRef.current?.emit('createRoom', code), [])
  const joinRoom = useCallback((code) => socketRef.current?.emit('joinRoom', code), [])
  const sendMove = useCallback((boardIndex, squareIndex) => socketRef.current?.emit('move', { boardIndex, squareIndex }), [])
  // A rematch needs both players: ask, and the server starts it once the other agrees.
  const requestRematch = useCallback(() => {
    socketRef.current?.emit('rematchRequest')
    setRematch((r) => (r === 'opponent' ? r : 'me'))
  }, [])

  return { status, roomId, playerSymbol, message, endReason, rematch, createRoom, joinRoom, sendMove, requestRematch }
}
