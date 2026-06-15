import express from 'express';
import { WebSocketServer } from 'ws';
import http from 'http';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// In-memory storage (replace with database in production)
const users = new Map();
const conversations = new Map();
const messages = new Map();
const connections = new Map();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (users.has(username)) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcryptjs.hash(password, 10);
    const userId = uuidv4();

    users.set(username, {
      id: userId,
      username,
      password: hashedPassword,
      createdAt: new Date(),
    });

    const token = jwt.sign({ userId, username }, JWT_SECRET);
    res.json({ token, userId, username });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = users.get(username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcryptjs.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id, username }, JWT_SECRET);
    res.json({ token, userId: user.id, username });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/conversations', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    const decoded = jwt.verify(token, JWT_SECRET);
    const { name, participants, isGroupChat } = req.body;

    const conversationId = uuidv4();
    conversations.set(conversationId, {
      id: conversationId,
      name,
      participants: [...new Set([decoded.userId, ...participants])],
      isGroupChat,
      createdAt: new Date(),
      createdBy: decoded.userId,
    });

    res.json(conversations.get(conversationId));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/conversations', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    const decoded = jwt.verify(token, JWT_SECRET);
    const userConversations = Array.from(conversations.values()).filter(
      (conv) => conv.participants.includes(decoded.userId)
    );

    res.json(userConversations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/messages/:conversationId', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    jwt.verify(token, JWT_SECRET);
    const { conversationId } = req.params;

    const conversationMessages = Array.from(messages.values()).filter(
      (msg) => msg.conversationId === conversationId
    );

    res.json(conversationMessages.sort((a, b) => a.timestamp - b.timestamp));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// WebSocket
wss.on('connection', (ws) => {
  let userId = null;
  let conversationId = null;

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);

      if (message.type === 'authenticate') {
        const token = message.token;
        const decoded = jwt.verify(token, JWT_SECRET);
        userId = decoded.userId;
        conversationId = message.conversationId;
        connections.set(userId, ws);
        console.log(`User ${decoded.username} connected to conversation ${conversationId}`);
      }

      if (message.type === 'message' && userId && conversationId) {
        const msgId = uuidv4();
        const msg = {
          id: msgId,
          conversationId,
          userId,
          username: Array.from(users.values()).find((u) => u.id === userId)?.username,
          text: message.text,
          timestamp: Date.now(),
        };

        messages.set(msgId, msg);

        const conversation = conversations.get(conversationId);
        if (conversation) {
          conversation.participants.forEach((participantId) => {
            const participantWs = connections.get(participantId);
            if (participantWs && participantWs.readyState === 1) {
              participantWs.send(JSON.stringify({ type: 'message', payload: msg }));
            }
          });
        }
      }
    } catch (error) {
      console.error('WebSocket error:', error);
      ws.send(JSON.stringify({ type: 'error', message: error.message }));
    }
  });

  ws.on('close', () => {
    connections.delete(userId);
    console.log(`User ${userId} disconnected`);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

server.listen(PORT, () => {
  console.log(`Chat server running on http://localhost:${PORT}`);
  console.log(`WebSocket available at ws://localhost:${PORT}`);
});
