import React, { useState } from 'react';
import { Phone, Video, Info, Users } from 'lucide-react';
import Avatar from './Avatar';
import GroupInfoModal from './GroupInfoModal';
import './ChatHeader.css';

export default function ChatHeader({ chat, isOnline, membersCount }) {
  const [showGroupInfo, setShowGroupInfo] = useState(false);

  if (!chat) return null;

  const isGroup = chat.type === 'group';
  const name = isGroup ? chat.data.name : chat.data.username;
  const src = chat.data.avatar;

  let subtitle;
  if (isGroup) {
    subtitle = `${membersCount || 0} members`;
  } else {
    subtitle = isOnline ? 'Online' : 'Offline';
  }

  return (
    <>
      <div className="chat-header">
        <div className="chat-header-info">
          <div className="chat-header-avatar">
            <Avatar src={src} name={name} size={40} />
            {!isGroup && isOnline && <span className="header-online-dot" />}
          </div>
          <div>
            <h3 className="chat-header-name">{name}</h3>
            <p className={`chat-header-sub ${!isGroup && isOnline ? 'online' : ''}`}>
              {subtitle}
            </p>
          </div>
        </div>

        <div className="chat-header-actions">
          {isGroup && (
            <button className="icon-btn" title="Group Info" onClick={() => setShowGroupInfo(true)}>
              <Users size={18} />
            </button>
          )}
          <button className="icon-btn" title="Info">
            <Info size={18} />
          </button>
        </div>
      </div>

      {showGroupInfo && isGroup && (
        <GroupInfoModal group={chat.data} onClose={() => setShowGroupInfo(false)} />
      )}
    </>
  );
}
