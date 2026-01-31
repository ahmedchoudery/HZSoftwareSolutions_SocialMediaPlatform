# HZSoftwareSolutions_SocialMediaPlatform

An Instagram-like social media platform (Minigram) built for the HZSoftwareSolutions Full Stack Development internship.

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript (vanilla)
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (Mongoose)

## Features

- **User profiles** — Profile picture, bio, full name, private account option
- **Posts** — Create posts with image and caption; like and comment
- **Feed** — Personalized feed with posts from people you follow
- **Stories** — 24-hour stories in the feed; add stories from profile
- **Highlights** — Save stories into named highlights on profile
- **Follow system** — Follow/unfollow; follow requests for private accounts; accept/reject requests
- **DMs** — Direct messages: conversations list, send and receive messages
- **Search** — Search users by username or full name
- **Follow requests** — View and accept/reject pending requests (when account is private)

## Project Structure

```
├── client/                 # Frontend (static HTML/CSS/JS)
│   ├── assets/            # Default avatar, etc.
│   ├── css/style.css       # Global styles
│   ├── js/
│   │   ├── api.js          # API client, auth helpers
│   │   ├── auth.js         # Login redirect helper
│   │   ├── feed.js         # Feed + stories
│   │   ├── profile.js      # Profile page
│   │   ├── post.js         # Single post / create post
│   │   ├── messages.js     # DMs
│   │   ├── search.js       # User search
│   │   ├── follow-requests.js
│   │   └── edit-profile.js
│   ├── index.html          # Feed
│   ├── login.html, register.html
│   ├── profile.html, post.html
│   ├── messages.html, search.html
│   ├── follow-requests.html, edit-profile.html
│   ├── create-story.html, story-viewer.html, highlight.html
│   └── ...
├── server/                 # Backend
│   ├── config/db.js       # MongoDB connection
│   ├── middleware/auth.middleware.js
│   ├── models/            # User, Post, Comment, Follow, Story, Highlight, Conversation, Message
│   ├── routes/            # auth, user, post, follow, message, story, highlight
│   ├── uploads/           # Uploaded images (gitkeep)
│   ├── .env               # PORT, MONGO_URI, JWT_SECRET
│   └── server.js
└── README.md
```

## Setup

1. **MongoDB**  
   Have MongoDB running locally (or set `MONGO_URI` in `server/.env`).

2. **Backend**
   ```bash
   cd server
   npm install
   cp .env.example .env   # if you have one, else create .env with:
   # PORT=5000
   # MONGO_URI=mongodb://127.0.0.1:27017/minigram
   # JWT_SECRET=your_secret
   npm start
   ```
   Server runs at `http://localhost:5000`.

3. **Frontend**  
   Open `client/index.html` in a browser (or use a static server, e.g. `npx serve client`).  
   For login/register and API calls to work, either:
   - Serve the client from the same origin as the API, or
   - Use a static server and ensure CORS is enabled (already set in `server.js`).

## API Overview

- `POST /api/auth/register` — Register (username, email, password, fullName)
- `POST /api/auth/login` — Login (email, password)
- `GET /api/users/me` — Current user (auth)
- `PUT /api/users/me` — Update profile (auth)
- `POST /api/users/me/avatar` — Upload profile picture (auth, multipart)
- `GET /api/users/search?q=` — Search users (auth)
- `GET /api/users/:id` — User profile + posts + highlights (auth)
- `GET /api/posts/feed` — Feed posts (auth)
- `POST /api/posts` — Create post (auth, multipart)
- `GET /api/posts/:id` — Post + comments (auth)
- `POST /api/posts/:id/like` — Toggle like (auth)
- `POST /api/posts/:id/comments` — Add comment (auth)
- `POST /api/follow/:userId` — Follow / send request (auth)
- `DELETE /api/follow/:userId` — Unfollow (auth)
- `GET /api/follow/requests` — Pending follow requests (auth)
- `PUT /api/follow/requests/:id/accept` — Accept request (auth)
- `GET /api/messages/conversations` — List DMs (auth)
- `POST /api/messages/conversations` — Start/get conversation (body: userId)
- `GET /api/messages/conversations/:id/messages` — Get messages (auth)
- `POST /api/messages/conversations/:id/messages` — Send message (auth)
- `GET /api/stories/feed` — Stories feed (auth)
- `POST /api/stories` — Add story (auth, multipart)
- `GET /api/highlights/user/:userId` — User highlights (auth)
- `GET /api/highlights/:id` — Single highlight (auth)

All auth routes require header: `Authorization: Bearer <token>`.

## License

Part of HZSoftwareSolutions internship project.
