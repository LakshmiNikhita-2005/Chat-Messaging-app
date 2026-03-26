import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Plus, Users, MessageSquare, LogOut, Settings, Hash } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useSocket } from '../../context/SocketContext';
import Avatar from '../Chat/Avatar';
import CreateGroupModal from '../Chat/CreateGroupModal';
import './Sidebar.css';
import { formatDistanceToNow } from 'date-fns';

export default function Sidebar({ onOpenProfile }) {
  const { user, logout } = useAuth();
  const { conversations, groups, openChat, activeChat, combinedChats } = useChat();
  const { onlineUsers } = useSocket();
  const [tab, setTab] = useState('chats'); // 'chats' | 'groups' | 'people'
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Load all users when people tab is active
  useEffect(() => {
    if (tab === 'people') {
      setLoadingUsers(true);
      axios.get('/api/users')
        .then(r => setAllUsers(r.data))
        .catch(() => {})
        .finally(() => setLoadingUsers(false));
    }
  }, [tab]);

  // Search
  useEffect(() => {
    const t = setTimeout(async () => {
      if (search.trim()) {
        try {
          const { data } = await axios.get(`/api/users/search?q=${search}`);
          setSearchResults(data);
        } catch {}
      } else {
        setSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const isOnline = (userId) => onlineUsers[userId]?.isOnline ?? false;

  const isActive = (type, id) =>
    activeChat?.type === type && activeChat?.data?._id === id;

  // ── Chats Tab: shows both direct conversations AND groups ──
  const renderChats = () => {
    if (searchResults.length > 0) {
      // When searching, show only user search results
      return searchResults.map(u => (
        <button
          key={u._id}
          className={`sidebar-item ${isActive('direct', u._id) ? 'active' : ''}`}
          onClick={() => openChat('direct', u)}
        >
          <div className="sidebar-item-avatar">
            <Avatar src={u.avatar} name={u.username} size={42} />
            {isOnline(u._id) && <span className="online-dot" />}
          </div>
          <div className="sidebar-item-info">
            <div className="sidebar-item-header">
              <span className="sidebar-item-name">{u.username}</span>
            </div>
            <span className="sidebar-item-preview truncate">
              {isOnline(u._id) ? 'Online' : 'Tap to chat'}
            </span>
          </div>
        </button>
      ));
    }

    const combined = combinedChats();

    if (combined.length === 0) {
      return (
        <div className="sidebar-empty">
          <MessageSquare size={32} opacity={0.3} />
          <p>No conversations yet</p>
          <span>Search for users or create a group</span>
        </div>
      );
    }

    return combined.map(item => {
      if (item._chatType === 'group') {
        // Render group entry
        return (
          <button
            key={`group-${item._id}`}
            className={`sidebar-item ${isActive('group', item._id) ? 'active' : ''}`}
            onClick={() => openChat('group', item)}
          >
            <div className="sidebar-item-avatar">
              <Avatar src={item.avatar} name={item.name} size={42} />
              {/* Group badge icon */}
              <span style={{
                position: 'absolute', bottom: 0, right: 0,
                background: 'var(--accent)', borderRadius: '50%',
                width: 16, height: 16, display: 'flex', alignItems: 'center',
                justifyContent: 'center', border: '2px solid var(--bg-sidebar)',
                fontSize: 8, color: 'white', fontWeight: 700,
              }}>
                #
              </span>
            </div>
            <div className="sidebar-item-info">
              <div className="sidebar-item-header">
                <span className="sidebar-item-name">{item.name}</span>
                <span className="sidebar-item-badge">{item.members?.length}</span>
              </div>
              <span className="sidebar-item-preview truncate">
                {item.lastMessage
                  ? `${item.lastMessage.sender?.username}: ${
                      item.lastMessage.messageType === 'text'
                        ? item.lastMessage.content
                        : `📎 ${item.lastMessage.messageType}`
                    }`
                  : item.description || 'No messages yet'}
              </span>
            </div>
          </button>
        );
      }

      // Render direct conversation entry
      const u = item.user || item;
      const lastMsg = item.lastMessage?.lastMessage;
      const online = isOnline(u._id);
      return (
        <button
          key={`direct-${u._id}`}
          className={`sidebar-item ${isActive('direct', u._id) ? 'active' : ''}`}
          onClick={() => openChat('direct', u)}
        >
          <div className="sidebar-item-avatar">
            <Avatar src={u.avatar} name={u.username} size={42} />
            {online && <span className="online-dot" />}
          </div>
          <div className="sidebar-item-info">
            <div className="sidebar-item-header">
              <span className="sidebar-item-name">{u.username}</span>
              {lastMsg && (
                <span className="sidebar-item-time">
                  {formatDistanceToNow(new Date(lastMsg.createdAt), { addSuffix: false })}
                </span>
              )}
            </div>
            <span className="sidebar-item-preview truncate">
              {lastMsg
                ? lastMsg.messageType === 'text'
                  ? lastMsg.content
                  : `📎 ${lastMsg.messageType}`
                : online ? 'Online' : 'Tap to chat'}
            </span>
          </div>
        </button>
      );
    });
  };

  // ── Groups Tab: groups only ──
  const renderGroups = () => {
    if (groups.length === 0) {
      return (
        <div className="sidebar-empty">
          <Hash size={32} opacity={0.3} />
          <p>No groups yet</p>
          <span>Create a group to chat together</span>
        </div>
      );
    }
    return groups.map(group => (
      <button
        key={group._id}
        className={`sidebar-item ${isActive('group', group._id) ? 'active' : ''}`}
        onClick={() => openChat('group', group)}
      >
        <div className="sidebar-item-avatar">
          <Avatar src={group.avatar} name={group.name} size={42} />
        </div>
        <div className="sidebar-item-info">
          <div className="sidebar-item-header">
            <span className="sidebar-item-name">{group.name}</span>
            <span className="sidebar-item-badge">{group.members?.length}</span>
          </div>
          <span className="sidebar-item-preview truncate">
            {group.lastMessage
              ? `${group.lastMessage.sender?.username}: ${
                  group.lastMessage.messageType === 'text'
                    ? group.lastMessage.content
                    : `📎 ${group.lastMessage.messageType}`
                }`
              : group.description || 'No messages yet'}
          </span>
        </div>
      </button>
    ));
  };

  const renderPeople = () => {
    const items = searchResults.length > 0 ? searchResults : allUsers;
    return items.map(u => (
      <button
        key={u._id}
        className={`sidebar-item ${isActive('direct', u._id) ? 'active' : ''}`}
        onClick={() => openChat('direct', u)}
      >
        <div className="sidebar-item-avatar">
          <Avatar src={u.avatar} name={u.username} size={42} />
          {isOnline(u._id) && <span className="online-dot" />}
        </div>
        <div className="sidebar-item-info">
          <div className="sidebar-item-header">
            <span className="sidebar-item-name">{u.username}</span>
            <span className={`status-text ${isOnline(u._id) ? 'online' : 'offline'}`}>
              {isOnline(u._id) ? 'Online' : 'Offline'}
            </span>
          </div>
          <span className="sidebar-item-preview truncate">{u.email}</span>
        </div>
      </button>
    ));
  };

  return (
    <aside className="sidebar">
      {/* Header */}
      <div className="sidebar-header">
        <button className="sidebar-profile-btn" onClick={onOpenProfile}>
          <Avatar src={user?.avatar} name={user?.username} size={36} />
          <div className="sidebar-profile-info">
            <span className="sidebar-profile-name">{user?.username}</span>
            <span className="sidebar-profile-status">● Online</span>
          </div>
        </button>
        <button className="icon-btn" onClick={logout} title="Logout">
          <LogOut size={18} />
        </button>
      </div>

      {/* Search */}
      <div className="sidebar-search">
        <Search size={15} className="search-icon" />
        <input
          type="text"
          placeholder="Search users..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Tabs */}
      <div className="sidebar-tabs">
        <button className={tab === 'chats' ? 'active' : ''} onClick={() => setTab('chats')}>
          <MessageSquare size={15} /> Chats
        </button>
        <button className={tab === 'groups' ? 'active' : ''} onClick={() => setTab('groups')}>
          <Hash size={15} /> Groups
        </button>
        <button className={tab === 'people' ? 'active' : ''} onClick={() => setTab('people')}>
          <Users size={15} /> People
        </button>
      </div>

      {/* Create group button — visible in both Chats and Groups tab */}
      {(tab === 'groups' || tab === 'chats') && (
        <button className="create-group-btn" onClick={() => setShowCreateGroup(true)}>
          <Plus size={16} /> New Group
        </button>
      )}

      {/* List */}
      <div className="sidebar-list">
        {tab === 'chats' && renderChats()}
        {tab === 'groups' && renderGroups()}
        {tab === 'people' && (loadingUsers
          ? <div className="sidebar-loading">Loading...</div>
          : renderPeople())}
      </div>

      {showCreateGroup && <CreateGroupModal onClose={() => setShowCreateGroup(false)} />}
    </aside>
  );
}