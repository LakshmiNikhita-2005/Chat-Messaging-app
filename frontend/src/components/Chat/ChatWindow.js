import React, { useEffect, useRef, useState } from 'react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import ChatHeader from './ChatHeader';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import './ChatWindow.css';

export default function ChatWindow() {
  const { activeChat, messages, loadingMessages, markAsRead, typing } = useChat();
  const { user } = useAuth();
  const { onlineUsers } = useSocket();
  const bottomRef = useRef(null);
  const [replyTo, setReplyTo] = useState(null);

  const chatId = activeChat?.type === 'direct'
    ? activeChat.data._id
    : activeChat.data._id;

  const chatMessages = messages[chatId] || [];

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  // Mark last message as read
  useEffect(() => {
    const lastMsg = chatMessages[chatMessages.length - 1];
    if (lastMsg && lastMsg.sender?._id !== user._id) {
      markAsRead(lastMsg._id, lastMsg.sender?._id);
    }
  }, [chatMessages.length]);

  const typingUsers = typing[chatId] || [];
  const isOnline = activeChat?.type === 'direct'
    ? onlineUsers[activeChat.data._id]?.isOnline ?? activeChat.data.isOnline
    : false;

  // Group messages by date
  const groupedMessages = () => {
    const groups = [];
    let lastDate = null;

    chatMessages.forEach((msg) => {
      const date = new Date(msg.createdAt).toDateString();
      if (date !== lastDate) {
        groups.push({ type: 'date', date, id: `date-${date}` });
        lastDate = date;
      }
      groups.push({ type: 'message', msg });
    });
    return groups;
  };

  return (
    <div className="chat-window">
      <ChatHeader
        chat={activeChat}
        isOnline={isOnline}
        membersCount={activeChat?.type === 'group' ? activeChat.data.members?.length : null}
      />

      <div className="chat-messages">
        {loadingMessages && (
          <div className="chat-loading">Loading messages...</div>
        )}

        {!loadingMessages && chatMessages.length === 0 && (
          <div className="chat-no-messages">
            <div className="chat-no-messages-icon">👋</div>
            <p>Start the conversation!</p>
          </div>
        )}

        {groupedMessages().map((item) => {
          if (item.type === 'date') {
            return (
              <div key={item.id} className="date-divider">
                <span>{item.date === new Date().toDateString() ? 'Today' : item.date}</span>
              </div>
            );
          }
          const { msg } = item;
          const isMine = msg.sender?._id === user._id || msg.sender === user._id;
          return (
            <MessageBubble
              key={msg._id}
              message={msg}
              isMine={isMine}
              onReply={() => setReplyTo(msg)}
            />
          );
        })}

        {typingUsers.length > 0 && (
          <div className="typing-indicator">
            <div className="typing-dots">
              <span /><span /><span />
            </div>
            <span className="typing-text">
              {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing
            </span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <MessageInput
        chatId={chatId}
        chatType={activeChat?.type}
        replyTo={replyTo}
        onClearReply={() => setReplyTo(null)}
      />
    </div>
  );
}
