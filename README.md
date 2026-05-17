# AI Recipe Generator

Production-ready MERN recipe generator built from the Vite React UI boilerplate.

## Stack

- Client: Vite, React, React Router, TanStack Query, Axios, Tailwind CSS, react-hot-toast
- Server: Node.js, Express, MongoDB, Mongoose, JWT auth, httpOnly refresh cookies, Zod validation
- AI: Google Generative AI SDK for Gemini recipe generation

## Project Structure

```txt
ai-recipe-generator/
├── client/
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── server.js
├── package.json
└── README.md
```

## Setup

1. Install dependencies:

```bash
npm run install:all
```

2. Create environment files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

3. Configure `server/.env`:

- `MONGO_URI`: MongoDB Atlas connection string or local MongoDB URI.
- `GEMINI_API_KEY`: Google AI Studio Gemini API key.
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET`: long random strings.
- `CLIENT_URL`: usually `http://localhost:5173` during development.

4. Run the app:

```bash
npm run dev
```

Client runs on Vite's local URL, typically `http://localhost:5173`.
Server runs on `http://localhost:8000`.

## Features Implemented

- Register, login, logout, refresh-token sessions, protected frontend/backend routes.
- Gemini recipe generation with structured JSON output and prompt constraints.
- Generated recipes are stored by user in MongoDB.
- Recipe list, search/filter, detail view, favorite toggle, delete.
- Pantry CRUD with expiry tracking and “generate from pantry”.
- Dashboard stats backed by API data.
- Request validation, security middleware, CORS credentials, auth and AI rate limiting.

## Useful Scripts

```bash
npm run dev          # client and server together
npm run dev:client   # Vite only
npm run dev:server   # Express only
npm run build        # production client build
npm run lint         # client lint
```

## Notes

- Refresh tokens are stored as httpOnly cookies and hashed in MongoDB before persistence.
- Access tokens are returned to the SPA and attached to API requests by Axios.
- The meal planner and shopping list remain UI-local placeholders from the boilerplate.
