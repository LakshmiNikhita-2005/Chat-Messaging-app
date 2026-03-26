import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { useChat } from '../../context/ChatContext';
import Avatar from './Avatar';
import './NotificationToast.css';

export default function NotificationToast() {
  const { notifications, dismissNotification } = useSocket();
  const { openChat } = useChat();

  // Auto-dismiss after 5s
  useEffect(() => {
    if (notifications.length === 0) return;
    const latest = notifications[0];
    const timer = setTimeout(() => dismissNotification(latest.id), 5000);
    return () => clearTimeout(timer);
  }, [notifications]);

  if (notifications.length === 0) return null;

  const notif = notifications[0];

  const handleClick = () => {
    if (notif.type === 'message' && notif.fromId) {
      openChat('direct', { _id: notif.fromId, username: notif.from, avatar: notif.avatar });
    }
    dismissNotification(notif.id);
  };

  return (
    <div className="toast-container">
      <div className="toast fade-in" onClick={handleClick}>
        <Avatar src={notif.avatar} name={notif.from} size={36} />
        <div className="toast-body">
          <div className="toast-from">
            {notif.type === 'group' ? `${notif.from} in ${notif.groupName}` : notif.from}
          </div>
          <div className="toast-content">{notif.content}</div>
        </div>
        <button
          className="toast-close"
          onClick={(e) => { e.stopPropagation(); dismissNotification(notif.id); }}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
