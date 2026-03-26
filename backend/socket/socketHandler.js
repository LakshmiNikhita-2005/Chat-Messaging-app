const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Group = require('../models/Group');

module.exports = (io) => {
  // Authenticate socket connections
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error'));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id;
    console.log(`✅ User connected: ${socket.user.username} (${socket.id})`);

    // Update user online status
    await User.findByIdAndUpdate(userId, { isOnline: true, socketId: socket.id });
    io.emit('user:status', { userId, isOnline: true });

    // Join personal room
    socket.join(userId.toString());

    // Join group rooms
    const groups = await Group.find({ 'members.user': userId });
    groups.forEach(group => socket.join(group._id.toString()));

    // ─── Direct Message ───────────────────────────────────────────────
    socket.on('message:send', async (data) => {
      const { receiverId, content, messageType, mediaUrl, mediaName, mediaSize, replyTo } = data;

      try {
        const message = await Message.create({
          sender: userId,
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

        // Emit to sender and receiver rooms
        io.to(userId.toString()).emit('message:new', populated);
        io.to(receiverId).emit('message:new', populated);

        // Send push notification
        socket.to(receiverId).emit('notification:new', {
          type: 'message',
          from: socket.user.username,
          fromId: userId,
          content: messageType === 'text' ? content : `📎 ${messageType}`,
          avatar: socket.user.avatar,
        });
      } catch (err) {
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // ─── Group Message ────────────────────────────────────────────────
    socket.on('group:message:send', async (data) => {
      const { groupId, content, messageType, mediaUrl, mediaName, mediaSize, replyTo } = data;

      try {
        const group = await Group.findById(groupId);
        if (!group) return socket.emit('error', { message: 'Group not found' });

        const isMember = group.members.some(m => m.user.toString() === userId.toString());
        if (!isMember) return socket.emit('error', { message: 'Not a group member' });

        const message = await Message.create({
          sender: userId,
          group: groupId,
          content,
          messageType: messageType || 'text',
          mediaUrl,
          mediaName,
          mediaSize,
          replyTo: replyTo || null,
        });

        // Update last message
        await Group.findByIdAndUpdate(groupId, { lastMessage: message._id });

        const populated = await message.populate([
          { path: 'sender', select: 'username avatar' },
          { path: 'replyTo' },
        ]);

        // Emit to group room
        io.to(groupId).emit('group:message:new', populated);

        // Notify other members
        socket.to(groupId).emit('notification:new', {
          type: 'group',
          groupId,
          groupName: group.name,
          from: socket.user.username,
          content: messageType === 'text' ? content : `📎 ${messageType}`,
          avatar: socket.user.avatar,
        });
      } catch (err) {
        socket.emit('error', { message: 'Failed to send group message' });
      }
    });

    // ─── Typing Indicator ─────────────────────────────────────────────
    socket.on('typing:start', ({ to, isGroup }) => {
      if (isGroup) {
        socket.to(to).emit('typing:start', { userId, username: socket.user.username, chatId: to });
      } else {
        io.to(to).emit('typing:start', { userId, username: socket.user.username, chatId: userId.toString() });
      }
    });

    socket.on('typing:stop', ({ to, isGroup }) => {
      if (isGroup) {
        socket.to(to).emit('typing:stop', { userId, chatId: to });
      } else {
        io.to(to).emit('typing:stop', { userId, chatId: userId.toString() });
      }
    });

    // ─── Read Receipts ────────────────────────────────────────────────
    socket.on('message:read', async ({ messageId, senderId }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        const alreadyRead = message.readBy.some(r => r.user.toString() === userId.toString());
        if (!alreadyRead) {
          message.readBy.push({ user: userId });
          await message.save();
        }

        io.to(senderId).emit('message:read', { messageId, readBy: userId });
      } catch (err) {}
    });

    // ─── Message Delivered ────────────────────────────────────────────
    socket.on('message:delivered', async ({ messageId, senderId }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        const alreadyDelivered = message.deliveredTo.some(d => d.user.toString() === userId.toString());
        if (!alreadyDelivered) {
          message.deliveredTo.push({ user: userId });
          await message.save();
        }

        io.to(senderId).emit('message:delivered', { messageId, deliveredTo: userId });
      } catch (err) {}
    });

    // ─── Join new group room ──────────────────────────────────────────
    socket.on('group:join', ({ groupId }) => {
      socket.join(groupId);
    });

    // ─── Disconnect ───────────────────────────────────────────────────
    socket.on('disconnect', async () => {
      console.log(`❌ User disconnected: ${socket.user.username}`);
      await User.findByIdAndUpdate(userId, {
        isOnline: false,
        socketId: '',
        lastSeen: new Date(),
      });
      io.emit('user:status', { userId, isOnline: false, lastSeen: new Date() });
    });
  });
};
