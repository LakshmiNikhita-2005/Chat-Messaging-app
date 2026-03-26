# 💬 ChatApp — Full Stack Messaging Application

A full-featured real-time chat application built with **React**, **Node.js**, **Express**, **MongoDB**, and **Socket.IO**.

---

## ✅ Features

- 🔐 **User Registration & Login** — JWT-based authentication with bcrypt password hashing
- 💬 **Private Messaging** — Real-time direct messages between users
- 👥 **Group Chats** — Create groups, add/remove members, admin controls
- 📎 **Media Sharing** — Send images, videos, documents, and audio via Cloudinary
- 🔒 **End-to-End Encryption Ready** — Public key storage infrastructure included
- ✅ **Read & Delivered Receipts** — Double tick indicators like WhatsApp
- ⌨️ **Typing Indicators** — Live "is typing..." status
- 🔔 **Push Notifications** — In-app toast notifications for new messages
- 🟢 **Online/Offline Status** — Real-time presence with last seen
- 💬 **Reply to Messages** — Reply-to threading with preview
- 🗑️ **Delete Messages** — Soft delete with "This message was deleted" placeholder
- 🔍 **User Search** — Search by username or email
- 🖼️ **Avatar Upload** — Upload and change profile photo

---

## 🏗️ Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | React 18, React Router v6, Socket.IO Client |
| Backend     | Node.js, Express.js                 |
| Database    | MongoDB + Mongoose                  |
| Real-time   | Socket.IO                           |
| Auth        | JWT + bcryptjs                      |
| File Upload | Cloudinary + Multer                 |
| Styling     | Custom CSS with CSS Variables       |

---

## 📁 Project Structure

```
chat-app/
├── backend/
│   ├── server.js              # Entry point, Socket.IO setup
│   ├── .env.example           # Environment variables template
│   ├── package.json
│   ├── models/
│   │   ├── User.js            # User schema
│   │   ├── Message.js         # Message schema
│   │   └── Group.js           # Group schema
│   ├── routes/
│   │   ├── auth.js            # Register, login, profile
│   │   ├── users.js           # Search, list users
│   │   ├── messages.js        # DMs and group messages
│   │   ├── groups.js          # Group CRUD
│   │   └── upload.js          # Cloudinary file upload
│   ├── middleware/
│   │   └── auth.js            # JWT protect middleware
│   └── socket/
│       └── socketHandler.js   # All Socket.IO events
└── frontend/
    ├── package.json
    ├── .env.example
    └── src/
        ├── App.js             # Routes + providers
        ├── index.js
        ├── index.css          # Global styles + CSS variables
        ├── context/
        │   ├── AuthContext.js  # Auth state (user, token, login/logout)
        │   ├── SocketContext.js# Socket connection + online users
        │   └── ChatContext.js  # Messages, conversations, groups
        └── components/
            ├── Auth/
            │   ├── LoginPage.js
            │   ├── RegisterPage.js
            │   └── Auth.css
            ├── Layout/
            │   ├── ChatLayout.js   # Main shell
            │   ├── Sidebar.js      # Conversations + groups + people tabs
            │   ├── ChatLayout.css
            │   └── Sidebar.css
            └── Chat/
                ├── Avatar.js            # Auto color-coded avatars
                ├── ChatWindow.js        # Message list
                ├── ChatHeader.js        # Chat title + status
                ├── MessageBubble.js     # Individual message
                ├── MessageInput.js      # Text + file send input
                ├── EmptyState.js        # Welcome screen
                ├── NotificationToast.js # Push notifications
                ├── ProfileModal.js      # Edit profile
                ├── CreateGroupModal.js  # New group wizard
                ├── GroupInfoModal.js    # Group details + members
                └── *.css               # Component styles
```

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js v18+
- MongoDB (local or [MongoDB Atlas](https://cloud.mongodb.com))
- [Cloudinary](https://cloudinary.com) account (free tier works)

---

### 1. Clone / Extract the project

```bash
cd chat-app
```

---

### 2. Backend Setup

```bash
cd backend
npm install
```

Create your `.env` file:
```bash
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/chatapp
JWT_SECRET=your_super_secret_key_change_this
JWT_EXPIRE=7d
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
CLIENT_URL=http://localhost:3000
```

Start the backend:
```bash
npm run dev       # Development (with nodemon)
# or
npm start         # Production
```

The server will run on **http://localhost:5000**

---

### 3. Frontend Setup

```bash
cd ../frontend
npm install
```

Create your `.env` file:
```bash
cp .env.example .env
```

Edit `.env`:
```env
REACT_APP_API_URL=http://localhost:5000
REACT_APP_SOCKET_URL=http://localhost:5000
```

Start the frontend:
```bash
npm start
```

The app will open at **http://localhost:3000**

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/update-profile` | Update bio/avatar |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | All users (except self) |
| GET | `/api/users/search?q=` | Search users |
| GET | `/api/users/:id` | Get user by ID |

### Messages
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/messages/direct/:userId` | Get DM history |
| POST | `/api/messages/direct` | Send DM |
| GET | `/api/messages/group/:groupId` | Get group messages |
| POST | `/api/messages/group` | Send group message |
| PUT | `/api/messages/:id/read` | Mark as read |
| DELETE | `/api/messages/:id` | Delete message |
| GET | `/api/messages/conversations/list` | Recent conversations |

### Groups
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/groups` | Create group |
| GET | `/api/groups` | My groups |
| GET | `/api/groups/:id` | Group details |
| PUT | `/api/groups/:id` | Update group |
| POST | `/api/groups/:id/members` | Add member |
| DELETE | `/api/groups/:id/members/:userId` | Remove member |

### Upload
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload/media` | Upload image/video/document |
| POST | `/api/upload/avatar` | Upload avatar |

---

## 🔌 Socket.IO Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `message:send` | `{ receiverId, content, messageType, mediaUrl, replyTo }` | Send DM |
| `group:message:send` | `{ groupId, content, messageType, mediaUrl, replyTo }` | Send group message |
| `typing:start` | `{ to, isGroup }` | Start typing |
| `typing:stop` | `{ to, isGroup }` | Stop typing |
| `message:read` | `{ messageId, senderId }` | Mark read |
| `message:delivered` | `{ messageId, senderId }` | Mark delivered |
| `group:join` | `{ groupId }` | Join group room |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `message:new` | Message object | New DM received |
| `group:message:new` | Message object | New group message |
| `user:status` | `{ userId, isOnline, lastSeen }` | Online status change |
| `typing:start` | `{ userId, username, chatId }` | User started typing |
| `typing:stop` | `{ userId, chatId }` | User stopped typing |
| `message:read` | `{ messageId, readBy }` | Message read receipt |
| `message:delivered` | `{ messageId, deliveredTo }` | Delivery receipt |
| `notification:new` | `{ type, from, content, avatar }` | Push notification |

---

## 🛡️ Security Features

- Passwords hashed with **bcrypt** (salt rounds: 12)
- **JWT** tokens with configurable expiry
- Protected routes via middleware
- Input validation with **express-validator**
- File type and size restrictions on uploads
- Socket.IO connections authenticated with JWT

---

## 🌐 Deployment

### Backend (e.g., Railway / Render)
1. Set all environment variables in your hosting platform
2. Change `MONGO_URI` to your MongoDB Atlas connection string
3. Set `CLIENT_URL` to your frontend's deployed URL

### Frontend (e.g., Vercel / Netlify)
1. Set `REACT_APP_API_URL` and `REACT_APP_SOCKET_URL` to your backend's URL
2. Run `npm run build` and deploy the `build/` folder

---

## 📝 Notes

- **File uploads** require a Cloudinary account. Get free credentials at [cloudinary.com](https://cloudinary.com)
- **MongoDB** can be local (`mongodb://localhost:27017/chatapp`) or Atlas cloud
- The app supports media up to **20MB** per file
- Messages are paginated (50 per load)

---

## 🤝 Contributing

Feel free to fork and extend with features like:
- Voice/video calls (WebRTC)
- Message reactions/emoji
- Message search
- Dark/light theme toggle
- Mobile PWA support
