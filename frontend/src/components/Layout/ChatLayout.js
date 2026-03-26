import React, { useState } from 'react';
import Sidebar from './Sidebar';
import ChatWindow from '../Chat/ChatWindow';
import EmptyState from '../Chat/EmptyState';
import NotificationToast from '../Chat/NotificationToast';
import ProfileModal from '../Chat/ProfileModal';
import { useChat } from '../../context/ChatContext';
import './ChatLayout.css';

export default function ChatLayout() {
  const { activeChat } = useChat();
  const [showProfile, setShowProfile] = useState(false);

  return (
    <div className="chat-layout">
      <Sidebar onOpenProfile={() => setShowProfile(true)} />
      <main className="chat-main">
        {activeChat ? <ChatWindow /> : <EmptyState />}
      </main>
      <NotificationToast />
      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </div>
  );
}
