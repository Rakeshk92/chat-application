import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [tab, setTab] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [newConversation, setNewConversation] = useState({ name: '', participants: '', isGroupChat: false });
  const wsRef = useRef(null);

  const API_URL = 'http://localhost:3001';

  // Authentication
  const handleAuth = async (isSignup) => {
    try {
      const endpoint = isSignup ? '/api/auth/register' : '/api/auth/login';
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) throw new Error('Auth failed');

      const { token, userId } = await response.json();
      localStorage.setItem('token', token);
      localStorage.setItem('userId', userId);
      localStorage.setItem('username', username);
      setCurrentUser({ token, userId, username });
      setTab('chats');
      setUsername('');
      setPassword('');
    } catch (error) {
      alert(`Error: ${error.message}`);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    setCurrentUser(null);
    setConversations([]);
    setMessages([]);
    setSelectedConversation(null);
    if (wsRef.current) wsRef.current.close();
  };

  // Load conversations
  const loadConversations = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        setConversations(await response.json());
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  // Load messages
  const loadMessages = async (conversationId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/messages/${conversationId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        setMessages(await response.json());
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  // Select conversation
  const handleSelectConversation = (conversation) => {
    setSelectedConversation(conversation);
    loadMessages(conversation.id);
    connectWebSocket(conversation.id);
  };

  // Connect WebSocket
  const connectWebSocket = (conversationId) => {
    if (wsRef.current) wsRef.current.close();

    const token = localStorage.getItem('token');
    wsRef.current = new WebSocket('ws://localhost:3001');

    wsRef.current.onopen = () => {
      wsRef.current.send(JSON.stringify({
        type: 'authenticate',
        token,
        conversationId,
      }));
    };

    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'message') {
        setMessages((prev) => [...prev, data.payload]);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  };

  // Send message
  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedConversation || !wsRef.current) return;

    wsRef.current.send(JSON.stringify({
      type: 'message',
      text: newMessage,
    }));

    setNewMessage('');
  };

  // Create conversation
  const handleCreateConversation = async () => {
    try {
      const token = localStorage.getItem('token');
      const participantIds = newConversation.participants
        .split(',')
        .map((p) => p.trim());

      const response = await fetch(`${API_URL}/api/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newConversation.name,
          participants: participantIds,
          isGroupChat: newConversation.isGroupChat,
        }),
      });

      if (response.ok) {
        await loadConversations();
        setNewConversation({ name: '', participants: '', isGroupChat: false });
        setTab('chats');
      }
    } catch (error) {
      alert(`Error: ${error.message}`);
    }
  };

  // Load initial data
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userId = localStorage.getItem('userId');
    const username = localStorage.getItem('username');

    if (token && userId) {
      setCurrentUser({ token, userId, username });
      loadConversations();
    }
  }, []);

  if (!currentUser) {
    return (
      <div className="app-container auth-container">
        <div className="auth-form">
          <h1>Chat App</h1>
          <div className="auth-tabs">
            <button
              className={`tab-btn ${tab === 'login' ? 'active' : ''}`}
              onClick={() => setTab('login')}
            >
              Login
            </button>
            <button
              className={`tab-btn ${tab === 'signup' ? 'active' : ''}`}
              onClick={() => setTab('signup')}
            >
              Sign Up
            </button>
          </div>

          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="input-field"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
          />

          <button
            className="btn btn-primary"
            onClick={() => handleAuth(tab === 'signup')}
          >
            {tab === 'login' ? 'Login' : 'Sign Up'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <h2>Chat</h2>
          <span className="username">@{currentUser.username}</span>
        </div>

        <div className="tabs">
          <button
            className={`tab-btn ${tab === 'chats' ? 'active' : ''}`}
            onClick={() => setTab('chats')}
          >
            Conversations
          </button>
          <button
            className={`tab-btn ${tab === 'new' ? 'active' : ''}`}
            onClick={() => setTab('new')}
          >
            New Chat
          </button>
        </div>

        {tab === 'chats' && (
          <div className="conversations-list">
            {conversations.length === 0 ? (
              <p className="empty-state">No conversations yet</p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`conversation-item ${selectedConversation?.id === conv.id ? 'active' : ''}`}
                  onClick={() => handleSelectConversation(conv)}
                >
                  <div className="conv-name">{conv.name}</div>
                  <div className="conv-info">
                    {conv.isGroupChat ? '👥 Group' : '👤 Direct'}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'new' && (
          <div className="new-conversation-form">
            <input
              type="text"
              placeholder="Conversation name"
              value={newConversation.name}
              onChange={(e) =>
                setNewConversation({ ...newConversation, name: e.target.value })
              }
              className="input-field"
            />
            <input
              type="text"
              placeholder="User IDs (comma-separated)"
              value={newConversation.participants}
              onChange={(e) =>
                setNewConversation({ ...newConversation, participants: e.target.value })
              }
              className="input-field"
            />
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={newConversation.isGroupChat}
                onChange={(e) =>
                  setNewConversation({ ...newConversation, isGroupChat: e.target.checked })
                }
              />
              Group Chat
            </label>
            <button className="btn btn-primary" onClick={handleCreateConversation}>
              Create
            </button>
          </div>
        )}

        <button className="btn btn-logout" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div className="chat-area">
        {selectedConversation ? (
          <>
            <div className="chat-header">
              <h3>{selectedConversation.name}</h3>
            </div>

            <div className="messages-container">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`message ${msg.userId === currentUser.userId ? 'own' : 'other'}`}
                >
                  <div className="message-author">{msg.username}</div>
                  <div className="message-text">{msg.text}</div>
                  <div className="message-time">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>

            <div className="message-input-area">
              <input
                type="text"
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                className="input-field"
              />
              <button className="btn btn-send" onClick={handleSendMessage}>
                Send
              </button>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <p>Select a conversation to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
