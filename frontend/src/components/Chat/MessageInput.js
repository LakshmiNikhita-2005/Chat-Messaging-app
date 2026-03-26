import React, { useState, useRef } from 'react';
import { Send, Paperclip, Image, X, Smile } from 'lucide-react';
import axios from 'axios';
import { useChat } from '../../context/ChatContext';
import './MessageInput.css';

export default function MessageInput({ chatId, chatType, replyTo, onClearReply }) {
  const { sendDirectMessage, sendGroupMessage, emitTyping } = useChat();
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const handleTyping = () => {
    emitTyping(chatId, chatType === 'group');
    clearTimeout(typingTimeoutRef.current);
  };

  const sendMessage = async (content, extra = {}) => {
    if (!content.trim() && !extra.mediaUrl) return;
    if (chatType === 'direct') {
      await sendDirectMessage(chatId, content, { replyTo: replyTo?._id, ...extra });
    } else {
      await sendGroupMessage(chatId, content, { replyTo: replyTo?._id, ...extra });
    }
    setText('');
    onClearReply();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(text);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(text);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setUploadProgress(0);

    try {
      const { data } = await axios.post('/api/upload/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        },
      });

      let messageType = 'document';
      if (file.type.startsWith('image/')) messageType = 'image';
      else if (file.type.startsWith('video/')) messageType = 'video';
      else if (file.type.startsWith('audio/')) messageType = 'audio';

      await sendMessage(text, {
        messageType,
        mediaUrl: data.url,
        mediaName: data.name,
        mediaSize: data.size,
      });
    } catch (err) {
      alert('File upload failed. Please try again.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  return (
    <div className="message-input-wrap">
      {replyTo && (
        <div className="reply-banner">
          <div className="reply-banner-content">
            <span className="reply-banner-label">Replying to {replyTo.sender?.username}</span>
            <span className="reply-banner-text truncate">
              {replyTo.messageType === 'text' ? replyTo.content : `📎 ${replyTo.messageType}`}
            </span>
          </div>
          <button onClick={onClearReply} className="reply-close">
            <X size={14} />
          </button>
        </div>
      )}

      {uploading && (
        <div className="upload-progress">
          <div className="upload-progress-bar" style={{ width: `${uploadProgress}%` }} />
          <span>Uploading... {uploadProgress}%</span>
        </div>
      )}

      <form className="message-input" onSubmit={handleSubmit}>
        <button
          type="button"
          className="input-icon-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Attach file"
          disabled={uploading}
        >
          <Paperclip size={18} />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          hidden
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
          onChange={handleFileUpload}
        />

        <textarea
          className="message-textarea"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            handleTyping();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={1}
          disabled={uploading}
        />

        <button
          type="submit"
          className={`send-btn ${text.trim() ? 'active' : ''}`}
          disabled={(!text.trim() && !uploading) || uploading}
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
