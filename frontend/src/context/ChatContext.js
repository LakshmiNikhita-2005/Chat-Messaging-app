import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [activeChat, setActiveChat] = useState(null); // { type: 'direct'|'group', data: {...} }
  const [messages, setMessages] = useState({});       // { chatId: [messages] }
  const [conversations, setConversations] = useState([]);
  const [groups, setGroups] = useState([]);
  const [typing, setTyping] = useState({});           // { chatId: [usernames] }
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Fetch conversations & groups on mount
  useEffect(() => {
    if (!user) return;
    fetchConversations();
    fetchGroups();
  }, [user]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return;

    // Direct message received
    socket.on('message:new', (message) => {
      const chatId = getChatId(message);
      setMessages(prev => ({
        ...prev,
        [chatId]: [...(prev[chatId] || []), message],
      }));
      updateConversationLastMessage(message);
    });

    // Group message received
    socket.on('group:message:new', (message) => {
      const chatId = message.group;
      setMessages(prev => ({
        ...prev,
        [chatId]: [...(prev[chatId] || []), message],
      }));
      updateGroupLastMessage(message);
    });

    // Typing events
    socket.on('typing:start', ({ userId, username, chatId }) => {
      setTyping(prev => ({
        ...prev,
        [chatId]: [...new Set([...(prev[chatId] || []), username])],
      }));
    });

    socket.on('typing:stop', ({ userId, chatId }) => {
      setTyping(prev => {
        const updated = { ...prev };
        if (updated[chatId]) {
          delete updated[chatId];
        }
        return updated;
      });
    });

    // Read receipts
    socket.on('message:read', ({ messageId, readBy }) => {
      setMessages(prev => {
        const updated = { ...prev };
        for (const chatId in updated) {
          updated[chatId] = updated[chatId].map(msg =>
            msg._id === messageId
              ? { ...msg, readBy: [...(msg.readBy || []), { user: readBy }] }
              : msg
          );
        }
        return updated;
      });
    });

    return () => {
      socket.off('message:new');
      socket.off('group:message:new');
      socket.off('typing:start');
      socket.off('typing:stop');
      socket.off('message:read');
    };
  }, [socket]);

  const getChatId = (message) => {
    if (message.group) return message.group;
    return message.sender._id === user?._id ? message.receiver._id : message.sender._id;
  };

  const updateConversationLastMessage = (message) => {
    setConversations(prev => {
      const chatId = message.sender._id === user?._id
        ? message.receiver._id || message.receiver
        : message.sender._id || message.sender;
      const exists = prev.find(c => c._id?.toString() === chatId?.toString() || c.user?._id?.toString() === chatId?.toString());
      if (exists) {
        return prev.map(c =>
          (c._id?.toString() === chatId?.toString() || c.user?._id?.toString() === chatId?.toString())
            ? { ...c, lastMessage: { lastMessage: message } }
            : c
        );
      }
      return prev;
    });
  };

  const updateGroupLastMessage = (message) => {
    setGroups(prev =>
      prev.map(g =>
        g._id?.toString() === message.group?.toString()
          ? { ...g, lastMessage: message }
          : g
      )
    );
  };

  const fetchConversations = async () => {
    try {
      const { data } = await axios.get('/api/messages/conversations/list');
      setConversations(data);
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  };

  const fetchGroups = async () => {
    try {
      const { data } = await axios.get('/api/groups');
      setGroups(data);
    } catch (err) {
      console.error('Failed to fetch groups:', err);
    }
  };

  const loadMessages = useCallback(async (chatId, type) => {
    if (messages[chatId]) return;
    setLoadingMessages(true);
    try {
      let data;
      if (type === 'direct') {
        const res = await axios.get(`/api/messages/direct/${chatId}`);
        data = res.data;
      } else {
        const res = await axios.get(`/api/messages/group/${chatId}`);
        data = res.data;
      }
      setMessages(prev => ({ ...prev, [chatId]: data }));
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  }, [messages]);

  const sendDirectMessage = async (receiverId, content, extra = {}) => {
    if (!socket) return;
    socket.emit('message:send', { receiverId, content, ...extra });
  };

  const sendGroupMessage = async (groupId, content, extra = {}) => {
    if (!socket) return;
    socket.emit('group:message:send', { groupId, content, ...extra });
  };

  const markAsRead = (messageId, senderId) => {
    if (!socket) return;
    socket.emit('message:read', { messageId, senderId });
  };

  const emitTyping = (to, isGroup = false) => {
    if (!socket) return;
    socket.emit('typing:start', { to, isGroup });
    setTimeout(() => socket.emit('typing:stop', { to, isGroup }), 3000);
  };

  const createGroup = async (name, description, memberIds) => {
    const { data } = await axios.post('/api/groups', { name, description, memberIds });
    setGroups(prev => [data, ...prev]);
    if (socket) socket.emit('group:join', { groupId: data._id });
    return data;
  };

  const deleteGroup = async (groupId) => {
    await axios.delete(`/api/groups/${groupId}`);
    setGroups(prev => prev.filter(g => g._id !== groupId));
    // Clear messages cache for this group
    setMessages(prev => {
      const updated = { ...prev };
      delete updated[groupId];
      return updated;
    });
    if (activeChat?.data?._id === groupId) {
      setActiveChat(null);
    }
  };

  const openChat = (type, data) => {
    setActiveChat({ type, data });
    const chatId = data._id;
    loadMessages(chatId, type);
  };

  // Build combined chat list: conversations + groups, sorted by last activity
  const combinedChats = () => {
    const directChats = conversations.map(c => ({
      ...c,
      _chatType: 'direct',
      _sortTime: c.lastMessage?.lastMessage?.createdAt || c.updatedAt || 0,
    }));

    const groupChats = groups.map(g => ({
      ...g,
      _chatType: 'group',
      _sortTime: g.lastMessage?.createdAt || g.updatedAt || 0,
    }));

    return [...directChats, ...groupChats].sort(
      (a, b) => new Date(b._sortTime) - new Date(a._sortTime)
    );
  };

  return (
    <ChatContext.Provider value={{
      activeChat, setActiveChat,
      messages, setMessages,
      conversations, fetchConversations,
      groups, fetchGroups, setGroups,
      typing,
      loadingMessages,
      loadMessages,
      sendDirectMessage,
      sendGroupMessage,
      markAsRead,
      emitTyping,
      createGroup,
      deleteGroup,
      openChat,
      combinedChats,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => useContext(ChatContext);