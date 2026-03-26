// EmptyState.js
import React from 'react';
import './EmptyState.css';

export default function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">💬</div>
      <h2>Welcome to ChatApp</h2>
      <p>Select a conversation or search for someone to start chatting</p>
      <div className="empty-features">
        <div className="empty-feature">🔒 End-to-end encrypted</div>
        <div className="empty-feature">📎 Send files, images & videos</div>
        <div className="empty-feature">👥 Create group chats</div>
        <div className="empty-feature">🔔 Real-time notifications</div>
      </div>
    </div>
  );
}
