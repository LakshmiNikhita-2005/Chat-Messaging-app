import React, { useState, useEffect, useRef } from 'react';
import { X, UserPlus, UserMinus, Crown, Trash2, Search, ChevronDown, ShieldCheck, ShieldOff, MoreVertical } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useSocket } from '../../context/SocketContext';
import Avatar from './Avatar';
import './Modal.css';

// Small dropdown menu for per-member actions
function MemberMenu({ onPromote, onDemote, onRemove, canPromote, canDemote, canRemove }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (!canPromote && !canDemote && !canRemove) return null;

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        className="icon-btn"
        onClick={() => setOpen(v => !v)}
        title="Member actions"
      >
        <MoreVertical size={15} />
      </button>
      {open && (
        <div style={{
          position: 'absolute', right: 0, top: '100%', zIndex: 50,
          background: 'var(--bg-tertiary)', border: '1px solid var(--border)',
          borderRadius: 8, minWidth: 170, boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden',
        }}>
          {canPromote && (
            <button
              onClick={() => { onPromote(); setOpen(false); }}
              style={menuItemStyle}
            >
              <ShieldCheck size={13} style={{ color: 'var(--accent)' }} />
              Promote to Admin
            </button>
          )}
          {canDemote && (
            <button
              onClick={() => { onDemote(); setOpen(false); }}
              style={menuItemStyle}
            >
              <ShieldOff size={13} style={{ color: 'var(--text-muted)' }} />
              Demote to Member
            </button>
          )}
          {canRemove && (
            <button
              onClick={() => { onRemove(); setOpen(false); }}
              style={{ ...menuItemStyle, color: 'var(--danger)' }}
            >
              <UserMinus size={13} />
              Remove from Group
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const menuItemStyle = {
  display: 'flex', alignItems: 'center', gap: 8,
  width: '100%', padding: '9px 14px', background: 'none',
  border: 'none', cursor: 'pointer', fontSize: 13,
  color: 'var(--text-primary)', textAlign: 'left',
  transition: 'background 0.15s',
};

export default function GroupInfoModal({ group: initialGroup, onClose }) {
  const { user } = useAuth();
  const { fetchGroups, setActiveChat } = useChat();
  const { onlineUsers } = useSocket();
  const [group, setGroup] = useState(initialGroup);
  const [loading, setLoading] = useState(false);

  // Add member state
  const [showAddMember, setShowAddMember] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [addSearch, setAddSearch] = useState('');
  const [addingUser, setAddingUser] = useState(false);

  // Derived: am I an admin? (check members[].role, not just group.admin)
  const myMembership = group.members?.find(m => {
    const mId = m.user?._id || m.user;
    return mId?.toString() === user._id?.toString();
  });
  const isAdmin = myMembership?.role === 'admin';

  // Am I the original creator?
  const isCreator = (group.admin?._id || group.admin)?.toString() === user._id?.toString();

  // Current member IDs for filtering in add-member panel
  const currentMemberIds = group.members?.map(m => (m.user?._id || m.user)?.toString()) || [];

  // Load all users when add member panel opens
  useEffect(() => {
    if (showAddMember) {
      axios.get('/api/users').then(r => setAllUsers(r.data)).catch(() => {});
    }
  }, [showAddMember]);

  const filteredUsers = allUsers.filter(u =>
    !currentMemberIds.includes(u._id?.toString()) &&
    u._id !== user._id &&
    (u.username?.toLowerCase().includes(addSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(addSearch.toLowerCase()))
  );

  // Re-fetch group after role changes to keep modal in sync
  const refreshGroup = async () => {
    try {
      const { data } = await axios.get(`/api/groups/${group._id}`);
      setGroup(data);
      fetchGroups();
    } catch {}
  };

  const handleAddMember = async (userId) => {
    setAddingUser(true);
    try {
      await axios.post(`/api/groups/${group._id}/members`, { userId });
      setShowAddMember(false);
      await refreshGroup();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add member');
    } finally {
      setAddingUser(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Remove this member from the group?')) return;
    setLoading(true);
    try {
      await axios.delete(`/api/groups/${group._id}/members/${memberId}`);
      await refreshGroup();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove member');
    } finally {
      setLoading(false);
    }
  };

  const handleChangeRole = async (memberId, newRole) => {
    const action = newRole === 'admin' ? 'promote this member to admin' : 'demote this admin to member';
    if (!window.confirm(`Are you sure you want to ${action}?`)) return;
    setLoading(true);
    try {
      const { data } = await axios.patch(
        `/api/groups/${group._id}/members/${memberId}/role`,
        { role: newRole }
      );
      setGroup(data);
      fetchGroups();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to change role');
    } finally {
      setLoading(false);
    }
  };

  const handleLeave = async () => {
    if (!window.confirm('Leave this group?')) return;
    setLoading(true);
    try {
      await axios.delete(`/api/groups/${group._id}/members/${user._id}`);
      fetchGroups();
      setActiveChat(null);
      onClose();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to leave group');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!window.confirm(`Permanently delete "${group.name}"? This cannot be undone and all messages will be lost.`)) return;
    setLoading(true);
    try {
      await axios.delete(`/api/groups/${group._id}`);
      fetchGroups();
      setActiveChat(null);
      onClose();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete group');
    } finally {
      setLoading(false);
    }
  };

  const adminCount = group.members?.filter(m => m.role === 'admin').length || 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{showAddMember ? 'Add Members' : 'Group Info'}</h3>
          <div style={{ display: 'flex', gap: 6 }}>
            {showAddMember && (
              <button className="icon-btn" onClick={() => setShowAddMember(false)} title="Back">
                <X size={18} />
              </button>
            )}
            <button className="icon-btn" onClick={onClose}><X size={18} /></button>
          </div>
        </div>

        {/* ── Add Member Panel ── */}
        {showAddMember ? (
          <div className="modal-body">
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="form-input"
                style={{ paddingLeft: 32 }}
                placeholder="Search users..."
                value={addSearch}
                onChange={e => setAddSearch(e.target.value)}
                autoFocus
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 320, overflowY: 'auto' }}>
              {filteredUsers.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>
                  {addSearch ? 'No matching users' : 'All users are already members'}
                </p>
              ) : (
                filteredUsers.map(u => (
                  <div key={u._id} className="group-member-item" style={{ justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Avatar src={u.avatar} name={u.username} size={36} />
                      <div className="group-member-info">
                        <div className="group-member-name">{u.username}</div>
                        <div className="group-member-role">{u.email}</div>
                      </div>
                    </div>
                    <button
                      className="modal-btn primary"
                      style={{ padding: '5px 12px', fontSize: 12 }}
                      onClick={() => handleAddMember(u._id)}
                      disabled={addingUser}
                    >
                      Add
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          /* ── Group Info Panel ── */
          <div className="modal-body">
            {/* Group avatar + name */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <Avatar src={group.avatar} name={group.name} size={64} />
              <h4 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{group.name}</h4>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {group.members?.length} members · {adminCount} admin{adminCount !== 1 ? 's' : ''}
              </span>
            </div>

            {group.description && (
              <div>
                <p className="section-label">Description</p>
                <div className="group-description">{group.description}</div>
              </div>
            )}

            {/* Members list */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <p className="section-label" style={{ marginBottom: 0 }}>Members</p>
                {isAdmin && (
                  <button
                    className="modal-btn primary"
                    style={{ padding: '4px 10px', fontSize: 12, gap: 4 }}
                    onClick={() => setShowAddMember(true)}
                  >
                    <UserPlus size={13} /> Add
                  </button>
                )}
              </div>

              <div className="group-members-list">
                {group.members?.map(m => {
                  const member = m.user || m;
                  const memberId = (member._id || member)?.toString();
                  const memberName = member.username || 'Unknown';
                  const isMe = memberId === user._id?.toString();
                  const memberIsAdmin = m.role === 'admin';
                  const memberIsCreator = (group.admin?._id || group.admin)?.toString() === memberId;
                  const isOnlineNow = onlineUsers[memberId]?.isOnline ?? member.isOnline;

                  // What actions can I take on this member?
                  const canPromote = isAdmin && !isMe && !memberIsAdmin;
                  const canDemote =
                    isAdmin &&
                    memberIsAdmin &&
                    // Can demote another admin if they're not the creator
                    (!memberIsCreator || isMe) &&
                    // Can demote myself (creator stepping down) only if another admin exists
                    !(isMe && memberIsCreator && adminCount <= 1) &&
                    // Regular admin cannot demote the creator
                    !(memberIsCreator && !isMe);
                  const canRemove =
                    isAdmin &&
                    !isMe &&
                    !memberIsCreator; // nobody can remove the original creator

                  return (
                    <div key={memberId} className="group-member-item">
                      <div style={{ position: 'relative' }}>
                        <Avatar src={member.avatar} name={memberName} size={36} />
                        {isOnlineNow && (
                          <span style={{
                            position: 'absolute', bottom: 0, right: 0,
                            width: 9, height: 9, background: 'var(--online)',
                            borderRadius: '50%', border: '2px solid var(--bg-secondary)',
                          }} />
                        )}
                      </div>

                      <div className="group-member-info">
                        <div className="group-member-name">
                          {memberName}{isMe ? ' (You)' : ''}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span className={`group-member-role ${memberIsAdmin ? 'admin' : ''}`}>
                            {memberIsCreator ? '👑 Creator' : memberIsAdmin ? '⚡ Admin' : 'Member'}
                          </span>
                        </div>
                      </div>

                      <MemberMenu
                        canPromote={canPromote}
                        canDemote={canDemote}
                        canRemove={canRemove}
                        onPromote={() => handleChangeRole(memberId, 'admin')}
                        onDemote={() => handleChangeRole(memberId, 'member')}
                        onRemove={() => handleRemoveMember(memberId)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="modal-footer">
          {/* Creator: Delete Group */}
          {isCreator && !showAddMember && (
            <button
              className="modal-btn secondary"
              onClick={handleDeleteGroup}
              disabled={loading}
              style={{ color: 'var(--danger)', marginRight: 'auto' }}
            >
              <Trash2 size={14} /> Delete Group
            </button>
          )}

          {/* Non-creator: Leave Group */}
          {!isCreator && !showAddMember && (
            <button
              className="modal-btn secondary"
              onClick={handleLeave}
              disabled={loading}
              style={{ color: 'var(--danger)', marginRight: 'auto' }}
            >
              Leave Group
            </button>
          )}

          <button className="modal-btn primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}