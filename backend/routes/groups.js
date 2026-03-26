const express = require('express');
const router = express.Router();
const Group = require('../models/Group');
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');

// Helper: check if a user has admin role inside group.members[]
const isMemberAdmin = (group, userId) =>
  group.members.some(
    m => m.user.toString() === userId.toString() && m.role === 'admin'
  );

// @route   POST /api/groups  - create group
router.post('/', protect, async (req, res) => {
  const { name, description, memberIds } = req.body;

  try {
    const members = [
      { user: req.user._id, role: 'admin' },
      ...(memberIds || []).map(id => ({ user: id, role: 'member' })),
    ];

    const group = await Group.create({
      name,
      description,
      admin: req.user._id, // original creator — kept for ownership/delete rights
      members,
    });

    const populated = await group.populate('members.user', 'username avatar isOnline');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/groups  - get user's groups
router.get('/', protect, async (req, res) => {
  try {
    const groups = await Group.find({
      'members.user': req.user._id,
      isActive: true,
    })
      .populate('members.user', 'username avatar isOnline')
      .populate('admin', 'username avatar')
      .populate('lastMessage')
      .sort({ updatedAt: -1 });

    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/groups/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('members.user', 'username avatar isOnline lastSeen')
      .populate('admin', 'username avatar');

    if (!group) return res.status(404).json({ message: 'Group not found' });
    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/groups/:id/members  - add member (any admin)
router.post('/:id/members', protect, async (req, res) => {
  const { userId } = req.body;

  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    if (!isMemberAdmin(group, req.user._id)) {
      return res.status(403).json({ message: 'Only admins can add members' });
    }

    const alreadyMember = group.members.some(m => m.user.toString() === userId);
    if (alreadyMember) {
      return res.status(400).json({ message: 'User is already a member' });
    }

    group.members.push({ user: userId, role: 'member' });
    await group.save();

    const updated = await Group.findById(group._id).populate('members.user', 'username avatar isOnline');
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/groups/:id/members/:userId  - remove member (admin or self-leave)
router.delete('/:id/members/:userId', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Not found' });

    const requesterIsAdmin = isMemberAdmin(group, req.user._id);
    const isSelf = req.params.userId === req.user._id.toString();

    if (!requesterIsAdmin && !isSelf) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Prevent any admin from removing the original creator (only creator can leave themselves)
    const isTargetCreator = group.admin.toString() === req.params.userId;
    if (isTargetCreator && !isSelf) {
      return res.status(403).json({ message: 'Cannot remove the group creator' });
    }

    group.members = group.members.filter(m => m.user.toString() !== req.params.userId);
    await group.save();

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/groups/:id  - update group info (any admin)
router.put('/:id', protect, async (req, res) => {
  const { name, description, avatar } = req.body;

  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Not found' });

    if (!isMemberAdmin(group, req.user._id)) {
      return res.status(403).json({ message: 'Only admins can update the group' });
    }

    group.name = name || group.name;
    group.description = description || group.description;
    group.avatar = avatar || group.avatar;
    await group.save();

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PATCH /api/groups/:id/members/:userId/role  - promote or demote
// Body: { role: 'admin' | 'member' }
// Rules:
//   - Requester must be an admin
//   - Any admin can promote a member → admin
//   - Any admin can demote another admin → member (except the original creator)
//   - The original creator CAN step down themselves, but only if another admin exists
router.patch('/:id/members/:userId/role', protect, async (req, res) => {
  const { role } = req.body;

  if (!['admin', 'member'].includes(role)) {
    return res.status(400).json({ message: 'Role must be "admin" or "member"' });
  }

  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    if (!isMemberAdmin(group, req.user._id)) {
      return res.status(403).json({ message: 'Only admins can change roles' });
    }

    const targetMember = group.members.find(m => m.user.toString() === req.params.userId);
    if (!targetMember) {
      return res.status(404).json({ message: 'Member not found in group' });
    }

    const isTargetCreator = group.admin.toString() === req.params.userId;
    const isSelf = req.user._id.toString() === req.params.userId;

    // Block demoting the original creator by someone else
    if (role === 'member' && isTargetCreator && !isSelf) {
      return res.status(403).json({
        message: 'Cannot demote the group creator. They can step down themselves.',
      });
    }

    // Creator stepping down — ensure at least one other admin remains
    if (role === 'member' && isTargetCreator && isSelf) {
      const otherAdmins = group.members.filter(
        m => m.role === 'admin' && m.user.toString() !== req.params.userId
      );
      if (otherAdmins.length === 0) {
        return res.status(400).json({
          message: 'Promote another member to admin before stepping down',
        });
      }
    }

    targetMember.role = role;
    await group.save();

    const updated = await Group.findById(group._id)
      .populate('members.user', 'username avatar isOnline')
      .populate('admin', 'username avatar');

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/groups/:id  - permanently delete group (original creator only)
router.delete('/:id', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    if (group.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the group creator can delete this group' });
    }

    await Message.deleteMany({ group: group._id });
    await Group.findByIdAndDelete(group._id);

    res.json({ success: true, message: 'Group deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;