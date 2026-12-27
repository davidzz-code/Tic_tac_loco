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

// roomId -> { players: [{ id, symbol }], turn, rematch: Set<socketId> }
// The server owns whose turn it is, so a client can't play out of turn.
const rooms = new Map()

const isIndex = (n) => Number.isInteger(n) && n >= 0 && n <= 8

function roomOf(socket) {
  const roomId = socket.data.roomId
  return roomId ? rooms.get(roomId) : undefined
}

// Leaving (or disconnecting) ends the match for both: the room is closed and
// the opponent is told, so nobody can rejoin into a half-played game.
function leaveRoom(socket) {
  const roomId = socket.data.roomId
  if (!roomId) return
  const room = rooms.get(roomId)
  socket.leave(roomId)
  socket.data.roomId = null
  if (!room) return
  rooms.delete(roomId)
  for (const player of room.players) {
    if (player.id === socket.id) continue
    const other = io.sockets.sockets.get(player.id)
    other?.emit('opponentLeft')
    other?.leave(roomId)
    if (other) other.data.roomId = null
  }
}

io.on('connection', (socket) => {
  socket.on('createRoom', (roomId) => {
    if (typeof roomId !== 'string' || !ROOM_CODE.test(roomId)) {
      socket.emit('roomError', { code: 'invalid', message: 'Código de sala no válido.' })
      return
    }
    leaveRoom(socket)
    if (rooms.has(roomId)) {
      socket.emit('roomError', { code: 'exists', message: 'Esa sala ya existe, prueba otra.' })
      return
    }
    rooms.set(roomId, { players: [{ id: socket.id, symbol: HOST_SYMBOL }], turn: HOST_SYMBOL, rematch: new Set() })
    socket.join(roomId)
    socket.data.roomId = roomId
    socket.emit('roomCreated', { roomId, symbol: HOST_SYMBOL })
  })

  socket.on('joinRoom', (roomId) => {
    if (typeof roomId !== 'string' || !ROOM_CODE.test(roomId)) {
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
    room.players.push({ id: socket.id, symbol: GUEST_SYMBOL })
    socket.join(roomId)
    socket.data.roomId = roomId
    socket.emit('roomJoined', { roomId, symbol: GUEST_SYMBOL })
    io.to(roomId).emit('startGame')
  })

  // Only a member of a full room, on their turn, with valid indices, can move.
  socket.on('move', (payload) => {
    const room = roomOf(socket)
    const player = room?.players.find((p) => p.id === socket.id)
    const { boardIndex, squareIndex } = payload ?? {}
    if (!room || room.players.length < 2 || !player || player.symbol !== room.turn) return
    if (!isIndex(boardIndex) || !isIndex(squareIndex)) return
    room.turn = room.turn === HOST_SYMBOL ? GUEST_SYMBOL : HOST_SYMBOL
    room.rematch.clear()
    socket.to(socket.data.roomId).emit('opponentMove', { boardIndex, squareIndex })
  })

  // A rematch starts when both players have asked for it.
  socket.on('rematchRequest', () => {
    const room = roomOf(socket)
    if (!room || room.players.length < 2) return
    room.rematch.add(socket.id)
    if (room.rematch.size === room.players.length) {
      room.rematch.clear()
      room.turn = HOST_SYMBOL
      io.to(socket.data.roomId).emit('rematchStart')
    } else {
      socket.to(socket.data.roomId).emit('opponentWantsRematch')
    }
  })

  socket.on('leaveRoom', () => leaveRoom(socket))
  socket.on('disconnect', () => leaveRoom(socket))
})

server.listen(port, () => {
  console.log(`Server is running on port ${port}`)
})
