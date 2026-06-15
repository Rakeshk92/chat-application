# Chat Application

A real-time chat application built with Node.js, React, and WebSocket.

## ✨ Features

- ✅ **User Authentication** - Sign up & login with JWT
- ✅ **One-on-One Conversations** - Private direct messages
- ✅ **Group Chats** - Multiple participants in one conversation
- ✅ **Real-time Messaging** - WebSocket-powered instant delivery
- ✅ **Responsive UI** - Beautiful, mobile-friendly interface
- ✅ **Message History** - Persistent message storage per conversation

## 📁 Project Structure

```
.
├── server.js           # Express + WebSocket backend
├── src/
│   ├── App.jsx        # Main React component
│   ├── App.css        # Application styles
│   ├── main.jsx       # React entry point
│   └── index.css      # Global styles
├── index.html         # HTML template
├── vite.config.js     # Vite build config
├── package.json       # Dependencies & scripts
├── .env               # Environment config
└── README.md          # This file
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- npm or yarn

### Installation & Running

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the backend (Terminal 1):**
   ```bash
   npm run server
   ```
   - Server runs on `http://localhost:3001`
   - WebSocket on `ws://localhost:3001`

3. **Start the frontend (Terminal 2):**
   ```bash
   npm run dev
   ```
   - Frontend runs on `http://localhost:3000`

4. **Open your browser:**
   ```
   http://localhost:3000
   ```

## 📖 How to Use

### 1. Create Account
- Click "Sign Up"
- Choose a username and password
- Click "Sign Up" button

### 2. Create Conversation
- Click "New Chat" in sidebar
- Enter conversation name (e.g., "Project Discussion")
- Enter participant User IDs (comma-separated for group chats)
- Check "Group Chat" if it's a group conversation
- Click "Create"

### 3. Send Messages
- Select a conversation from the sidebar
- Type your message in the input field
- Press Enter or click "Send"
- Messages appear instantly for all participants

### 4. Logout
- Click "Logout" button at bottom of sidebar

## 🔗 API Endpoints

### Authentication
```
POST /api/auth/register
POST /api/auth/login
```

### Conversations
```
GET /api/conversations
POST /api/conversations
```

### Messages
```
GET /api/messages/:conversationId
```

### WebSocket
```
ws://localhost:3001
```

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, CSS3 |
| **Backend** | Node.js, Express 4 |
| **Real-time** | WebSocket (ws library) |
| **Auth** | JWT, bcryptjs |
| **Database** | In-memory (Maps) |

## 📝 Development Notes

- **In-memory storage**: Currently uses JavaScript Maps. For production, integrate a database (MongoDB, PostgreSQL, etc.)
- **JWT Secret**: Set `JWT_SECRET` environment variable in `.env` for production
- **CORS**: Currently allows all origins. Restrict in production
- **Two terminals required**: One for backend server, one for frontend dev server

## 🔐 Security Considerations for Production

- [ ] Replace in-memory storage with database
- [ ] Add rate limiting for auth endpoints
- [ ] Implement refresh token rotation
- [ ] Add input validation and sanitization
- [ ] Enable HTTPS/WSS in production
- [ ] Set secure environment variables
- [ ] Add user permissions/roles
- [ ] Implement message encryption

## 📦 Build for Production

```bash
npm run build
```
Creates optimized frontend build in `dist/` directory
