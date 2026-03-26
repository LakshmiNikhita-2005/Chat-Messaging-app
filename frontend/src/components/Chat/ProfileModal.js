import React, { useState, useRef } from 'react';
import { X, Camera, Save } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import Avatar from './Avatar';
import './Modal.css';

export default function ProfileModal({ onClose }) {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({ bio: user?.bio || '' });
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileRef = useRef(null);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let avatarUrl = user?.avatar;

      if (avatarFile) {
        const fd = new FormData();
        fd.append('avatar', avatarFile);
        const { data } = await axios.post('/api/upload/avatar', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        avatarUrl = data.url;
      }

      await updateProfile({ bio: form.bio, avatar: avatarUrl });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err) {
      alert('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>My Profile</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          {/* Avatar */}
          <div className="profile-avatar-wrap">
            <div className="profile-avatar-container">
              <Avatar src={avatarPreview} name={user?.username} size={80} />
              <button
                className="avatar-change-btn"
                onClick={() => fileRef.current?.click()}
                title="Change photo"
              >
                <Camera size={16} />
              </button>
            </div>
            <input ref={fileRef} type="file" hidden accept="image/*" onChange={handleAvatarChange} />
          </div>

          {/* Info */}
          <div className="profile-info-row">
            <label>Username</label>
            <div className="profile-value">{user?.username}</div>
          </div>

          <div className="profile-info-row">
            <label>Email</label>
            <div className="profile-value">{user?.email}</div>
          </div>

          <div className="profile-info-row">
            <label>Bio</label>
            <textarea
              className="profile-bio-input"
              value={form.bio}
              onChange={e => setForm({ ...form, bio: e.target.value })}
              placeholder="Write something about yourself..."
              maxLength={200}
              rows={3}
            />
            <span className="char-count">{form.bio.length}/200</span>
          </div>

          <div className="profile-info-row">
            <label>Member since</label>
            <div className="profile-value">
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="modal-btn secondary" onClick={onClose}>Cancel</button>
          <button className="modal-btn primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : success ? '✓ Saved!' : <><Save size={14} /> Save Changes</>}
          </button>
        </div>
      </div>
    </div>
  );
}
