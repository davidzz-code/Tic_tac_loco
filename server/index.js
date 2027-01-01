import { Server } from 'socket.io'
import { createServer } from 'node:http'
import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'

dotenv.config()
const port = process.env.PORT ?? 3000
// Comma-separated list of allowed web origins; any origin when unset.
const allowedOrigins = process.env.CLIENT_ORIGIN?.split(',').map((o) => o.trim()) ?? '*'

const app = express()
app.use(cors({ origin: allowedOrigins, methods: ['GET', 'POST'] }))

app.get('/', (req, res) => {
  res.send('Tic Tac Loco server is running')
})

const server = createServer(app)

const io = new Server(server, {
  cors: { origin: allowedOrigins, methods: ['GET', 'POST'] },
})

const HOST_SYMBOL = '✕'
const GUEST_SYMBOL = '○'
const ROOM_CODE = /^[A-Z0-9]{3,8}$/
const PLAYER_ID = /^[A-Za-z0-9-]{8,64}$/
const AVATAR_ID = /^[a-z]{1,12}$/
// Avatars made of parts: { color: '#rrggbb', ears, eyes, mouth, top, extra } (the client knows the options).
const AVATAR_PARTS = ['ears', 'eyes', 'mouth', 'top', 'extra']
const COLOR = /^#[0-9a-f]{6}$/i

// Keeps only well-formed fields. A string is a character id (or an animal id from old clients).
function cleanAvatar(value) {
  if (typeof value === 'string') return AVATAR_ID.test(value) ? value : null
  if (!value || typeof value !== 'object') return null
  const avatar = {}
  if (COLOR.test(value.color ?? '')) avatar.color = value.color
  for (const part of AVATAR_PARTS) if (AVATAR_ID.test(value[part] ?? '')) avatar[part] = value[part]
  return Object.keys(avatar).length ? avatar : null
}
// Mark colours { main, second } as colour ids (the client knows the palette); older clients send none.
const COLOR_ID = /^[a-z]{1,12}$/

function cleanColors(value) {
  if (!value || typeof value !== 'object') return null
  const { main, second } = value
  return COLOR_ID.test(main ?? '') && COLOR_ID.test(second ?? '') ? { main, second } : null
}
const NAME_MAX = 16
// How long a dropped player's seat is kept during a match before the room closes.
const RECONNECT_GRACE_MS = Number(process.env.RECONNECT_GRACE_MS ?? 60_000)

// roomId -> { players: [{ id, pid, symbol, profile, timer }], turn, moves: [[board, square]], startedAt, rematch: Set<pid|socketId> }
// The server owns whose turn it is (so a client can't play out of turn) and keeps the
// moves, so a player who drops can come back and rebuild the board.
// id is the current socket (null while disconnected); pid is the client's stable player id.
const rooms = new Map()

// "Buscar rival": players waiting for a random opponent, oldest first: [{ id, pid, profile }].
// The first two are paired into a normal room (the one who waited longer is ✕ and starts).
const queue = []
const MATCH_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

const isIndex = (n) => Number.isInteger(n) && n >= 0 && n <= 8

// createRoom / joinRoom accept { roomId, pid, profile } or, from older clients, the bare code.
function parseEntry(payload) {
  const data = typeof payload === 'string' ? { roomId: payload } : payload ?? {}
  const name = String(data.profile?.name ?? '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX)
  const avatar = cleanAvatar(data.profile?.avatar)
  const colors = cleanColors(data.profile?.colors)
  return {
    roomId: typeof data.roomId === 'string' ? data.roomId : '',
    pid: typeof data.pid === 'string' && PLAYER_ID.test(data.pid) ? data.pid : null,
    profile: { name, avatar, colors },
  }
}

const seatKey = (player) => player.pid ?? player.id
const publicPlayers = (room) => room.players.map(({ symbol, profile }) => ({ symbol, ...profile }))

function closeRoom(roomId, room, exceptSocketId) {
  rooms.delete(roomId)
  for (const player of room.players) {
    clearTimeout(player.timer)
    if (!player.id || player.id === exceptSocketId) continue
    const other = io.sockets.sockets.get(player.id)
    other?.emit('opponentLeft')
    other?.leave(roomId)
    if (other) other.data.roomId = null
  }
}

function leaveQueue(socket) {
  const index = queue.findIndex((entry) => entry.id === socket.id)
  if (index !== -1) queue.splice(index, 1)
}

// A fresh room code for a match (clients never type it, so it's longer than a friend's code).
function newMatchCode() {
  let code
  do {
    code = Array.from({ length: 6 }, () => MATCH_CODE_CHARS[Math.floor(Math.random() * MATCH_CODE_CHARS.length)]).join('')
  } while (rooms.has(code))
  return code
}

function roomOf(socket) {
  const roomId = socket.data.roomId
  return roomId ? rooms.get(roomId) : undefined
}

// Leaving on purpose ends the match for both: the room is closed and the opponent is told.
function leaveRoom(socket) {
  const roomId = socket.data.roomId
  if (!roomId) return
  const room = rooms.get(roomId)
  socket.leave(roomId)
  socket.data.roomId = null
  if (room) closeRoom(roomId, room, socket.id)
}

// A dropped connection mid-match keeps the seat for a while (the opponent is told);
// a room still waiting for its second player just closes.
function dropConnection(socket) {
  const roomId = socket.data.roomId
  const room = roomId && rooms.get(roomId)
  const player = room?.players.find((p) => p.id === socket.id)
  if (!room || !player || room.players.length < 2 || !player.pid) return leaveRoom(socket)
  player.id = null
  socket.data.roomId = null
  socket.to(roomId).emit('opponentDisconnected')
  player.timer = setTimeout(() => {
    if (rooms.get(roomId) === room) closeRoom(roomId, room)
  }, RECONNECT_GRACE_MS)
}

io.on('connection', (socket) => {
  socket.on('findMatch', (payload) => {
    const { pid, profile } = parseEntry(payload)
    leaveRoom(socket)
    leaveQueue(socket)
    // The longest-waiting player who is still connected and isn't this same player (another tab).
    queue.splice(0, queue.length, ...queue.filter((entry) => io.sockets.sockets.has(entry.id)))
    const index = queue.findIndex((entry) => !(pid && entry.pid === pid))
    if (index === -1) {
      queue.push({ id: socket.id, pid, profile })
      socket.emit('searching')
      return
    }
    const [waiting] = queue.splice(index, 1)
    const roomId = newMatchCode()
    const players = [
      { id: waiting.id, pid: waiting.pid, symbol: HOST_SYMBOL, profile: waiting.profile, timer: null },
      { id: socket.id, pid, symbol: GUEST_SYMBOL, profile, timer: null },
    ]
    const room = { players, turn: HOST_SYMBOL, moves: [], startedAt: null, rematch: new Set() }
    rooms.set(roomId, room)
    for (const [player, peer] of [[players[0], io.sockets.sockets.get(waiting.id)], [players[1], socket]]) {
      peer.join(roomId)
      peer.data.roomId = roomId
      peer.emit('matchFound', { roomId, symbol: player.symbol, players: publicPlayers(room) })
    }
  })

  socket.on('cancelMatch', (ack) => {
    leaveQueue(socket)
    if (typeof ack === 'function') ack()
  })

  socket.on('createRoom', (payload) => {
    const { roomId, pid, profile } = parseEntry(payload)
    if (!ROOM_CODE.test(roomId)) {
      socket.emit('roomError', { code: 'invalid', message: 'Código de sala no válido.' })
      return
    }
    leaveRoom(socket)
    leaveQueue(socket)
    if (rooms.has(roomId)) {
      socket.emit('roomError', { code: 'exists', message: 'Esa sala ya existe, prueba otra.' })
      return
    }
    rooms.set(roomId, { players: [{ id: socket.id, pid, symbol: HOST_SYMBOL, profile, timer: null }], turn: HOST_SYMBOL, moves: [], startedAt: null, rematch: new Set() })
    socket.join(roomId)
    socket.data.roomId = roomId
    socket.emit('roomCreated', { roomId, symbol: HOST_SYMBOL })
  })

  socket.on('joinRoom', (payload) => {
    const { roomId, pid, profile } = parseEntry(payload)
    if (!ROOM_CODE.test(roomId)) {
      socket.emit('roomError', { code: 'not_found', message: 'La sala no existe.' })
      return
    }
    const room = rooms.get(roomId)
    if (room?.players.some((p) => p.id === socket.id)) return
    if (!room) {
      socket.emit('roomError', { code: 'not_found', message: 'La sala no existe.' })
      return
    }
    if (room.players.length >= 2) {
      socket.emit('roomError', { code: 'full', message: 'La sala está llena.' })
      return
    }
    leaveRoom(socket)
    leaveQueue(socket)
    room.players.push({ id: socket.id, pid, symbol: GUEST_SYMBOL, profile, timer: null })
    socket.join(roomId)
    socket.data.roomId = roomId
    socket.emit('roomJoined', { roomId, symbol: GUEST_SYMBOL })
    io.to(roomId).emit('startGame', { players: publicPlayers(room) })
  })

  // Back after a dropped connection (or a reload): retake the seat and get the moves so far.
  socket.on('rejoinRoom', (payload) => {
    const { roomId, pid } = parseEntry(payload)
    const room = rooms.get(roomId)
    const player = pid && room?.players.find((p) => p.pid === pid)
    if (!room || !player || room.players.length < 2) {
      socket.emit('rejoinFailed')
      return
    }
    leaveRoom(socket)
    clearTimeout(player.timer)
    player.timer = null
    const previous = player.id && io.sockets.sockets.get(player.id)
    if (previous && previous.id !== socket.id) {
      previous.leave(roomId)
      previous.data.roomId = null
    }
    player.id = socket.id
    socket.join(roomId)
    socket.data.roomId = roomId
    socket.emit('resume', {
      roomId,
      symbol: player.symbol,
      moves: room.moves,
      // The game stopwatch starts with the first move.
      elapsedMs: room.startedAt ? Date.now() - room.startedAt : 0,
      players: publicPlayers(room),
      rematch: room.rematch.has(seatKey(player)) ? 'me' : room.rematch.size ? 'opponent' : null,
    })
    socket.to(roomId).emit('opponentReconnected')
  })

  // Only a member of a full room, on their turn, with valid indices, can move.
  socket.on('move', (payload) => {
    const room = roomOf(socket)
    const player = room?.players.find((p) => p.id === socket.id)
    const { boardIndex, squareIndex } = payload ?? {}
    if (!room || room.players.length < 2 || !player || player.symbol !== room.turn) return
    if (!isIndex(boardIndex) || !isIndex(squareIndex)) return
    room.turn = room.turn === HOST_SYMBOL ? GUEST_SYMBOL : HOST_SYMBOL
    room.moves.push([boardIndex, squareIndex])
    room.startedAt ??= Date.now()
    room.rematch.clear()
    socket.to(socket.data.roomId).emit('opponentMove', { boardIndex, squareIndex })
  })

  // A rematch starts when both players have asked for it.
  socket.on('rematchRequest', () => {
    const room = roomOf(socket)
    const player = room?.players.find((p) => p.id === socket.id)
    if (!room || room.players.length < 2 || !player) return
    room.rematch.add(seatKey(player))
    if (room.rematch.size === room.players.length) {
      room.rematch.clear()
      room.turn = HOST_SYMBOL
      room.moves = []
      room.startedAt = null
      io.to(socket.data.roomId).emit('rematchStart')
    } else {
      socket.to(socket.data.roomId).emit('opponentWantsRematch')
    }
  })

  // ack: lets the client close its connection only after the room is freed.
  socket.on('leaveRoom', (ack) => {
    leaveQueue(socket)
    leaveRoom(socket)
    if (typeof ack === 'function') ack()
  })
  socket.on('disconnect', () => {
    leaveQueue(socket)
    dropConnection(socket)
  })
})

server.listen(port, () => {
  console.log(`Server is running on port ${port}`)
})
