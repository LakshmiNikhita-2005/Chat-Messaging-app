import React, { useState } from 'react';
import { Reply, Check, CheckCheck, File } from 'lucide-react';
import { format } from 'date-fns';
import Avatar from './Avatar';
import './MessageBubble.css';

export default function MessageBubble({ message, isMine, onReply }) {
  const [showActions, setShowActions] = useState(false);

  if (message.isDeleted) {
    return (
      <div className={`bubble-wrap ${isMine ? 'mine' : 'theirs'}`}>
        <div className="bubble deleted">
          <span>This message was deleted</span>
        </div>
      </div>
    );
  }

  const isRead = message.readBy?.length > 0;
  const isDelivered = message.deliveredTo?.length > 0;

  const renderContent = () => {
    switch (message.messageType) {
      case 'image':
        return (
          <div className="bubble-media">
            <img
              src={message.mediaUrl}
              alt="media"
              className="bubble-image"
              onClick={() => window.open(message.mediaUrl, '_blank')}
            />
            {message.content && <p className="bubble-caption">{message.content}</p>}
          </div>
        );
      case 'video':
        return (
          <div className="bubble-media">
            <video src={message.mediaUrl} controls className="bubble-video" />
            {message.content && <p className="bubble-caption">{message.content}</p>}
          </div>
        );
      case 'document':
      case 'audio':
        return (
          <a href={message.mediaUrl} target="_blank" rel="noreferrer" className="bubble-file">
            <div className="bubble-file-icon"><File size={20} /></div>
            <div>
              <p className="bubble-file-name">{message.mediaName || 'File'}</p>
              {message.mediaSize && (
                <p className="bubble-file-size">
                  {(message.mediaSize / 1024).toFixed(1)} KB
                </p>
              )}
            </div>
          </a>
        );
      default:
        return <p className="bubble-text">{message.content}</p>;
    }
  };

  return (
    <div
      className={`bubble-wrap ${isMine ? 'mine' : 'theirs'} fade-in`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {!isMine && (
        <Avatar
          src={message.sender?.avatar}
          name={message.sender?.username}
          size={28}
        />
      )}

      <div className="bubble-content">
        {!isMine && message.group && (
          <span className="bubble-sender">{message.sender?.username}</span>
        )}

        {message.replyTo && (
          <div className="bubble-reply-preview">
            <span className="reply-sender">{message.replyTo.sender?.username || 'Unknown'}</span>
            <span className="reply-text truncate">
              {message.replyTo.content || `📎 ${message.replyTo.messageType}`}
            </span>
          </div>
        )}

        <div className={`bubble ${isMine ? 'mine' : 'theirs'}`}>
          {renderContent()}
          <div className="bubble-meta">
            <span className="bubble-time">
              {format(new Date(message.createdAt), 'HH:mm')}
            </span>
            {isMine && (
              <span className="bubble-status">
                {isRead
                  ? <CheckCheck size={12} color="#7c3aed" />
                  : isDelivered
                    ? <CheckCheck size={12} />
                    : <Check size={12} />}
              </span>
            )}
          </div>
        </div>

        {showActions && (
          <button className="bubble-action-btn" onClick={onReply} title="Reply">
            <Reply size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
