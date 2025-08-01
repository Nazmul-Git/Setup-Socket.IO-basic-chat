// pages/api/socket.js
import { Server } from 'socket.io';

export default function handler(req, res) {
  if (!res.socket.server.io) {
    console.log('✅ Initializing Socket.IO server...');

    const io = new Server(res.socket.server);
    res.socket.server.io = io;

    io.on('connection', (socket) => {
      console.log('🔌 User connected:', socket.id);

      socket.on('message', (msg) => {
        console.log('📨', msg);
        io.emit('message', msg);
      });

      // join a room 
      socket.on('join-room', (room) => {
        socket.join(room);
        console.log(`🧑🤝🧑 ${socket.id} joined room: ${room}`);
        socket.to(room).emit("message", `👋 New user joined room: ${room}`);
      });

      socket.on('send-room-message', ({ room, message }) => {
        io.to(room).emit('message', `💬 ${message}`);
      });

      socket.on('disconnect', () => {
        console.log('❌ User disconnected:', socket.id);
      });
    });
  }

  res.end();
}
