const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');

// @route   GET /api/messages/direct/:userId  - get DM conversation
router.get('/direct/:userId', protect, async (req, res) => {
  const { userId } = req.params;
  const { page = 1, limit = 50 } = req.query;

  try {
    const messages = await Message.find({
      $or: [
        { sender: req.user._id, receiver: userId },
        { sender: userId, receiver: req.user._id },
      ],
      isDeleted: false,
    })
      .populate('sender', 'username avatar')
      .populate('receiver', 'username avatar')
      .populate('replyTo')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/messages/group/:groupId
router.get('/group/:groupId', protect, async (req, res) => {
  const { page = 1, limit = 50 } = req.query;

  try {
    const messages = await Message.find({
      group: req.params.groupId,
      isDeleted: false,
    })
      .populate('sender', 'username avatar')
      .populate('replyTo')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/messages/direct  - send DM
router.post('/direct', protect, async (req, res) => {
  const { receiverId, content, messageType, mediaUrl, mediaName, mediaSize, replyTo } = req.body;

  try {
    const message = await Message.create({
      sender: req.user._id,
      receiver: receiverId,
      content,
      messageType: messageType || 'text',
      mediaUrl,
      mediaName,
      mediaSize,
      replyTo: replyTo || null,
    });

    const populated = await message.populate([
      { path: 'sender', select: 'username avatar' },
      { path: 'receiver', select: 'username avatar' },
      { path: 'replyTo' },
    ]);

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/messages/group  - send group message
router.post('/group', protect, async (req, res) => {
  const { groupId, content, messageType, mediaUrl, mediaName, mediaSize, replyTo } = req.body;

  try {
    const message = await Message.create({
      sender: req.user._id,
      group: groupId,
      content,
      messageType: messageType || 'text',
      mediaUrl,
      mediaName,
      mediaSize,
      replyTo: replyTo || null,
    });

    const populated = await message.populate([
      { path: 'sender', select: 'username avatar' },
      { path: 'replyTo' },
    ]);

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/messages/:id/read  - mark as read
router.put('/:id/read', protect, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ message: 'Message not found' });

    const alreadyRead = message.readBy.some(r => r.user.toString() === req.user._id.toString());
    if (!alreadyRead) {
      message.readBy.push({ user: req.user._id });
      await message.save();
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/messages/:id  - soft delete
router.delete('/:id', protect, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ message: 'Not found' });
    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    message.isDeleted = true;
    message.content = 'This message was deleted';
    await message.save();

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/messages/conversations  - get recent DM conversations
router.get('/conversations/list', protect, async (req, res) => {
  try {
    const messages = await Message.aggregate([
      {
        $match: {
          $or: [{ sender: req.user._id }, { receiver: req.user._id }],
          receiver: { $ne: null },
          isDeleted: false,
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$sender', req.user._id] },
              '$receiver',
              '$sender',
            ],
          },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$receiver', req.user._id] },
                    { $not: { $in: [req.user._id, '$readBy.user'] } },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    // Populate user info
    const User = require('../models/User');
    const populated = await Promise.all(
      messages.map(async (conv) => {
        const user = await User.findById(conv._id).select('username avatar isOnline lastSeen');
        return { ...conv, user };
      })
    );

    res.json(populated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
