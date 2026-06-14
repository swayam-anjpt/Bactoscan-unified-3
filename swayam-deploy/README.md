# Swayam — Bacteria Analysis Platform

An AI-powered bacteria identification platform for microbiologists and researchers.

## Tech Stack
- **Frontend:** React + Vite + TailwindCSS
- **Backend:** Express.js + SQLite + TypeScript
- **AI:** Groq (llama-3.2-vision) for image analysis
- **Auth:** Custom JWT-based auth + Google Sign-In

## Local Development

### Prerequisites
- Node.js 18+
- npm

### Setup

1. **Clone the repo**
   ```bash
   git clone https://github.com/YOUR_USERNAME/swayam.git
   cd swayam
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Create backend `.env`**
   ```bash
   # backend/.env
   GROQ_API_KEY=your_groq_api_key_here
   ```

4. **Create frontend `.env`**
   ```bash
   # frontend/.env
   VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id_here
   ```

5. **Run the app**
   ```bash
   cd backend
   npm run dev
   ```
   Open → http://localhost:3000

## Deployment

### Deploy to Railway
1. Push this repo to GitHub
2. Go to https://railway.app → New Project → Deploy from GitHub
3. Select this repo
4. Set environment variables:
   - `GROQ_API_KEY`
   - `NODE_ENV=production`
5. Railway auto-detects and deploys ✅

### Deploy to Render
1. Push to GitHub
2. Go to https://render.com → New Web Service
3. Connect GitHub repo
4. Set:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install && cd ../frontend && npm install && npm run build`
   - **Start Command:** `npm start`
5. Add environment variables and deploy ✅

## Project Structure
```
swayam/
├── backend/          # Express server + API routes
│   ├── server.ts     # Main server file
│   ├── .env          # API keys (not in git)
│   └── package.json
└── frontend/         # React app
    ├── src/
    ├── .env          # Client env vars (not in git)
    └── package.json
```