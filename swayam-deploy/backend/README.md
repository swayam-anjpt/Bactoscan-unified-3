# SWAYAM: AI-Powered Bacterial Identification System

SWAYAM is a cutting-edge, web-based platform designed for microbiologists and researchers to identify bacterial species from microscopic images using advanced AI. It leverages the power of Google's Gemini 3 Flash model to provide real-time analysis, morphological identification, and risk assessment.

## 🚀 Features

- **AI Analysis**: Instant identification of bacteria (e.g., *E. coli*, *S. aureus*) from microscopic slides.
- **Real-time Capture**: Use your device's camera to capture samples directly from a microscope eyepiece.
- **Comprehensive Reports**: Detailed scientific descriptions, Gram staining characteristics, and risk levels.
- **Scan History**: Securely store and review past analyses with cloud-synced history.
- **User Profiles**: Track research statistics, including total scans and species discovered.
- **Modern UI**: Dark/Light mode support with a high-performance, responsive interface.

## 🛠️ Tech Stack

### Frontend
- **Framework**: [React 19](https://react.dev/)
- **Build Tool**: [Vite 6](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/)
- **Animations**: [Framer Motion (motion/react)](https://www.framer.com/motion/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Routing**: [React Router DOM 7](https://reactrouter.com/)

### Backend & Services
- **Authentication**: [Firebase Auth](https://firebase.google.com/docs/auth) (Google & Email/Password)
- **Database**: [SQLite](https://www.sqlite.org/) (via `better-sqlite3`)
- **Server**: [Express](https://expressjs.com/) (Full-stack Node.js)
- **AI Engine**: [Google Gemini 3 Flash](https://ai.google.dev/) (via `@google/genai`)

## 📂 Project Structure

```text
/
├── src/
│   ├── components/          # UI Components
│   │   ├── Auth.tsx         # Login & Registration
│   │   ├── Dashboard.tsx    # Main Analysis Interface
│   │   ├── History.tsx      # Past Scan Records
│   │   ├── Profile.tsx      # User Settings & Stats
│   │   ├── LandingPage.tsx  # Public Home Page
│   │   └── Layout.tsx       # Navigation & Shell
│   ├── services/            # Business Logic & APIs
│   │   ├── geminiService.ts # AI Integration
│   │   └── historyService.ts# Firestore Operations
│   ├── context/             # React Context Providers
│   ├── lib/                 # Utility Functions
│   ├── types.ts             # TypeScript Interfaces
│   ├── firebase.ts          # Firebase Initialization
│   ├── App.tsx              # Main Entry & Routing
│   └── main.tsx             # React Mounting
├── firebase-applet-config.json # Firebase Credentials
├── firebase-blueprint.json    # Database Schema Definition
├── firestore.rules            # Security Rules
├── vite.config.ts             # Build Configuration
└── package.json               # Dependencies & Scripts
```

## ⚙️ Setup & Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd swayam
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment**:
   - Ensure `GEMINI_API_KEY` is set in your environment.
   - Update `firebase-applet-config.json` with your Firebase project credentials.

4. **Enable Firebase Providers**:
   - Go to Firebase Console > Authentication > Sign-in method.
   - Enable **Google** and **Email/Password**.

5. **Start Development Server**:
   ```bash
   npm run dev
   ```

## 🧪 Security

The project uses Firebase Security Rules to ensure:
- Users can only read/write their own scan history.
- User profiles are protected and only accessible by the owner.
- Strict data validation for all AI analysis records.

---
*Developed for the next generation of microbiological research.*
