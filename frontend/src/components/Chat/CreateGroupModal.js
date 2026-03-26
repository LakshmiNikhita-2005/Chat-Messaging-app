import React, { useState, useEffect } from 'react';
import { X, Search } from 'lucide-react';
import axios from 'axios';
import { useChat } from '../../context/ChatContext';
import Avatar from './Avatar';
import './Modal.css';

export default function CreateGroupModal({ onClose }) {
  const { createGroup } = useChat();
  const [step, setStep] = useState(1); // 1 = details, 2 = members
  const [form, setForm] = useState({ name: '', description: '' });
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get('/api/users').then(r => setUsers(r.data)).catch(() => {});
  }, []);

  const filtered = search
    ? users.filter(u =>
        u.username.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
      )
    : users;

  const toggleUser = (id) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleCreate = async () => {
    if (!form.name.trim()) { setError('Group name is required'); return; }
    setLoading(true);
    try {
      await createGroup(form.name.trim(), form.description.trim(), selected);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Create Group</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          {error && <div className="auth-error">{error}</div>}

          {step === 1 && (
            <>
              <div className="form-field">
                <label>Group Name *</label>
                <input
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Team Alpha"
                  maxLength={50}
                  autoFocus
                />
              </div>
              <div className="form-field">
                <label>Description</label>
                <input
                  className="form-input"
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  placeholder="What's this group about?"
                  maxLength={200}
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="form-field">
                <label>Add Members <span className="selected-count">({selected.length} selected)</span></label>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    className="form-input"
                    style={{ paddingLeft: 30 }}
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search users..."
                  />
                </div>
              </div>
              <div className="user-checkbox-list">
                {filtered.map(u => (
                  <label key={u._id} className={`user-checkbox-item ${selected.includes(u._id) ? 'selected' : ''}`}>
                    <Avatar src={u.avatar} name={u.username} size={32} />
                    <div style={{ flex: 1 }}>
                      <div className="user-checkbox-name">{u.username}</div>
                      <div className="user-checkbox-email">{u.email}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={selected.includes(u._id)}
                      onChange={() => toggleUser(u._id)}
                    />
                  </label>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          {step === 2 && (
            <button className="modal-btn secondary" onClick={() => setStep(1)}>Back</button>
          )}
          {step === 1 && (
            <button className="modal-btn secondary" onClick={onClose}>Cancel</button>
          )}
          {step === 1 ? (
            <button
              className="modal-btn primary"
              onClick={() => { if (!form.name.trim()) { setError('Group name is required'); return; } setError(''); setStep(2); }}
            >
              Next: Add Members
            </button>
          ) : (
            <button className="modal-btn primary" onClick={handleCreate} disabled={loading}>
              {loading ? 'Creating...' : 'Create Group'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
