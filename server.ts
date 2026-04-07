import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  const PORT = 3000;
  const userSockets = new Map<string, string>();

  // Socket.io logic for signaling
  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join-room", (roomId, userId) => {
      socket.join(roomId);
      userSockets.set(socket.id, userId); // Map socket.id to userId
      console.log(`User ${userId} (socket ${socket.id}) joined room ${roomId}`);
      // Notify others in the room about the new socket
      socket.to(roomId).emit("user-joined", { socketId: socket.id, userId });
    });

    socket.on("signal", (data: { to: string, signal: any }) => {
      // data: { to: targetSocketId, signal: webrtcSignal }
      io.to(data.to).emit("signal", {
        from: socket.id,
        signal: data.signal
      });
    });

    socket.on("moderation-action", (data: { roomId: string, targetId: string, action: string, adminId: string }) => {
      console.log(`Moderation action ${data.action} on ${data.targetId} in room ${data.roomId}`);
      io.to(data.roomId).emit("moderation-event", data);
    });

    socket.on("chat-message", (data: { roomId: string, userId: string, userName: string, text: string, time: string, borderColor: string }) => {
      socket.to(data.roomId).emit("chat-message", data);
    });

    socket.on("gift-action", (data: { roomId: string, giftId: string, senderName: string, recipientName: string }) => {
      socket.to(data.roomId).emit("gift-event", data);
    });

    socket.on("direct-message", (data: { id: string, fromId: string, fromName: string, toId: string, text: string, time: string }) => {
      const targetSocketId = userSockets.get(data.toId);
      if (targetSocketId) {
        io.to(targetSocketId).emit("direct-message", data);
      }
    });

    socket.on("typing", (data: any) => {
      if (data.isPrivate && data.toId) {
        const targetSocketId = userSockets.get(data.toId);
        if (targetSocketId) io.to(targetSocketId).emit("user-typing", data);
      } else {
        socket.to(data.roomId).emit("user-typing", data);
      }
    });

    socket.on("stop-typing", (data: any) => {
      if (data.isPrivate && data.toId) {
        const targetSocketId = userSockets.get(data.toId);
        if (targetSocketId) io.to(targetSocketId).emit("user-stop-typing", data);
      } else {
        socket.to(data.roomId).emit("user-stop-typing", data);
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
      // Remove from mapping
      for (const [userId, socketId] of userSockets.entries()) {
        if (socketId === socket.id) {
          userSockets.delete(userId);
          break;
        }
      }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
