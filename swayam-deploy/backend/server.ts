import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";
import Database from "better-sqlite3";
import cors from "cors";
import admin from "firebase-admin";
import fs from "fs";
import crypto from "crypto";
import Groq from "groq-sdk";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Groq
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || "" });
if (!process.env.GROQ_API_KEY) {
  console.warn("⚠️ WARNING: GROQ_API_KEY is not set. Analysis features will fail.");
}

// Initialize Firebase Admin
const firebaseConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
if (fs.existsSync(firebaseConfigPath)) {
  const config = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf-8"));
  admin.initializeApp({
    projectId: config.projectId,
  });
  console.log("✅ Firebase Admin initialized");
} else {
  console.warn("⚠️ firebase-applet-config.json not found, Firebase Admin not initialized");
}

// Initialize SQLite Database
let db: any;
try {
  db = new Database("swayam.db");
  db.pragma("journal_mode = WAL");
  console.log("✅ SQLite Database initialized");
} catch (err) {
  console.error("❌ Failed to initialize SQLite Database:", err);
  db = new Database(":memory:");
  console.log("⚠️ Using in-memory database fallback");
}

// Create Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    uid TEXT PRIMARY KEY,
    email TEXT,
    displayName TEXT,
    institution TEXT,
    totalScans INTEGER DEFAULT 0,
    speciesFound INTEGER DEFAULT 0,
    highRiskCases INTEGER DEFAULT 0,
    memberSince TEXT,
    role TEXT DEFAULT 'user',
    customModelId TEXT
  );

  CREATE TABLE IF NOT EXISTS scans (
    id TEXT PRIMARY KEY,
    userId TEXT,
    timestamp TEXT,
    bacteriaType TEXT,
    confidence REAL,
    gramType TEXT,
    shape TEXT,
    tag TEXT,
    bacteriaId TEXT,
    rfid TEXT,
    description TEXT,
    scientificDescription TEXT,
    imageUrl TEXT,
    stainType TEXT,
    magnification TEXT,
    notes TEXT,
    colonyEstimate INTEGER,
    riskLevel TEXT,
    feedback TEXT,
    verified BOOLEAN DEFAULT 0,
    FOREIGN KEY(userId) REFERENCES users(uid)
  );
`);

// Migrations: Add missing columns if they don't exist
const addColumnIfNotExists = (table: string, column: string, type: string) => {
  const info = db.prepare(`PRAGMA table_info(${table})`).all();
  const exists = info.some((col: any) => col.name === column);
  if (!exists) {
    console.log(`Adding column ${column} to table ${table}...`);
    db.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`).run();
  }
};

addColumnIfNotExists('users', 'role', "TEXT DEFAULT 'user'");
addColumnIfNotExists('users', 'customModelId', 'TEXT');
addColumnIfNotExists('users', 'password_hash', 'TEXT');
addColumnIfNotExists('users', 'salt', 'TEXT');
addColumnIfNotExists('scans', 'feedback', 'TEXT');
addColumnIfNotExists('scans', 'verified', 'BOOLEAN DEFAULT 0');

// Sessions table for custom auth
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    FOREIGN KEY(userId) REFERENCES users(uid)
  );
`);

// Helper: hash password
function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  // Request Logging (Only log errors to avoid confusion)
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      if (res.statusCode >= 400) {
        console.error(`${new Date().toISOString()} - ${req.method} ${req.url} - ${res.statusCode} (${duration}ms)`);
      }
    });
    next();
  });

  // Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // API Routes
  console.log("🚀 Registering API routes...");

  // ─── Custom Auth Endpoints (replaces Firebase Auth) ──────────────────────

  // Register
  app.post("/api/auth/register", (req, res) => {
    const { email, password, displayName, institution } = req.body;
    if (!email || !password || !displayName) {
      return res.status(400).json({ error: "Email, password and name are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters." });
    }
    const existing = db.prepare("SELECT uid FROM users WHERE email = ?").get(email);
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    const uid = crypto.randomUUID();
    const salt = crypto.randomBytes(16).toString('hex');
    const password_hash = hashPassword(password, salt);
    const admins = ['admin@swayam.com', 'projectsswayam@gmail.com'];
    const role = admins.includes(email) ? 'admin' : 'user';
    db.prepare(`
      INSERT INTO users (uid, email, displayName, institution, memberSince, role, password_hash, salt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uid, email, displayName, institution || '', new Date().toISOString(), role, password_hash, salt);
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare("INSERT INTO sessions (token, userId, createdAt) VALUES (?, ?, ?)").run(token, uid, new Date().toISOString());
    const user = db.prepare("SELECT uid, email, displayName, institution, role, memberSince FROM users WHERE uid = ?").get(uid);
    return res.json({ token, user });
  });

  // Login
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password are required." });
    const user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user) return res.status(401).json({ error: "Invalid email or password." });
    if (!user.password_hash || !user.salt) return res.status(401).json({ error: "Account has no password. Please re-register." });
    const hash = hashPassword(password, user.salt);
    if (hash !== user.password_hash) return res.status(401).json({ error: "Invalid email or password." });
    if (user.role === 'ban') return res.status(403).json({ error: "Your account has been suspended." });
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare("INSERT INTO sessions (token, userId, createdAt) VALUES (?, ?, ?)").run(token, user.uid, new Date().toISOString());
    const { password_hash, salt, ...safeUser } = user;
    return res.json({ token, user: safeUser });
  });

  // Me (verify token & get user)
  app.get("/api/auth/me", (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: "No token provided." });
    const session: any = db.prepare("SELECT * FROM sessions WHERE token = ?").get(token);
    if (!session) return res.status(401).json({ error: "Invalid or expired session." });
    const user: any = db.prepare("SELECT uid, email, displayName, institution, role, memberSince, totalScans, speciesFound, highRiskCases, customModelId FROM users WHERE uid = ?").get(session.userId);
    if (!user) return res.status(401).json({ error: "User not found." });
    return res.json({ user });
  });

  // Logout
  app.post("/api/auth/logout", (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return res.json({ success: true });
  });

  // Change password
  app.post("/api/auth/change-password", (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: "Not authenticated." });
    const session: any = db.prepare("SELECT * FROM sessions WHERE token = ?").get(token);
    if (!session) return res.status(401).json({ error: "Invalid session." });
    const user: any = db.prepare("SELECT * FROM users WHERE uid = ?").get(session.userId);
    if (!user) return res.status(404).json({ error: "User not found." });
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: "Both passwords required." });
    if (newPassword.length < 8) return res.status(400).json({ error: "New password must be at least 8 characters." });
    const hash = hashPassword(currentPassword, user.salt);
    if (hash !== user.password_hash) return res.status(401).json({ error: "Incorrect current password." });
    const newSalt = crypto.randomBytes(16).toString('hex');
    const newHash = hashPassword(newPassword, newSalt);
    db.prepare("UPDATE users SET password_hash = ?, salt = ? WHERE uid = ?").run(newHash, newSalt, user.uid);
    return res.json({ success: true });
  });

  // Google OAuth — verify Google ID token and create/login user
  app.post("/api/auth/google", async (req, res) => {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ error: "No credential provided." });
    try {
      const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`);
      const payload = await response.json();
      if (!response.ok || payload.error) return res.status(401).json({ error: "Invalid Google token." });

      const { sub: googleId, email, name } = payload;
      if (!email) return res.status(400).json({ error: "No email from Google account." });

      const admins = ['admin@swayam.com', 'projectsswayam@gmail.com'];
      const role = admins.includes(email) ? 'admin' : 'user';

      let user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
      if (!user) {
        const uid = `google_${googleId}`;
        db.prepare(`INSERT INTO users (uid, email, displayName, institution, memberSince, role) VALUES (?, ?, ?, ?, ?, ?)`)
          .run(uid, email, name || email.split('@')[0], '', new Date().toISOString(), role);
        user = db.prepare("SELECT * FROM users WHERE uid = ?").get(uid);
      }
      if (user.role === 'ban') return res.status(403).json({ error: "Your account has been suspended." });

      const token = crypto.randomBytes(32).toString('hex');
      db.prepare("INSERT INTO sessions (token, userId, createdAt) VALUES (?, ?, ?)").run(token, user.uid, new Date().toISOString());
      const { password_hash, salt, ...safeUser } = user;
      return res.json({ token, user: safeUser });
    } catch (err: any) {
      console.error("[Google Auth] Error:", err.message);
      return res.status(500).json({ error: "Google authentication failed." });
    }
  });

  app.get("/api/profile/:uid", (req, res) => {
    try {
      const user = db.prepare("SELECT * FROM users WHERE uid = ?").get(req.params.uid);
      res.json(user || null);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  app.post("/api/profile", (req, res) => {
    const profile = req.body;
    const admins = ['admin@swayam.com', 'projectsswayam@gmail.com'];
    const isAdminEmail = admins.includes(profile.email);
    console.log(`Saving profile for ${profile.email} (UID: ${profile.uid})`);
    try {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO users (uid, email, displayName, institution, totalScans, speciesFound, highRiskCases, memberSince, role, customModelId)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      let role = 'user';
      const existing = db.prepare("SELECT role FROM users WHERE uid = ? OR email = ?").get(profile.uid, profile.email) as any;
      if (existing) {
        role = existing.role;
        console.log(`Found existing role: ${role}`);
      }
      if (isAdminEmail) {
        role = 'admin';
        console.log(`Forcing admin role for ${profile.email}`);
      }

      stmt.run(
        profile.uid,
        profile.email,
        profile.displayName,
        profile.institution,
        profile.totalScans,
        profile.speciesFound,
        profile.highRiskCases,
        profile.memberSince,
        role,
        profile.customModelId || null
      );
      console.log(`Profile saved with role: ${role}`);
      res.json({ success: true });
    } catch (err) {
      console.error("Error saving profile:", err);
      res.status(500).json({ error: "Failed to save profile" });
    }
  });

  // Scans
  app.get("/api/scans/:uid", (req, res) => {
    try {
      const scans = db.prepare("SELECT * FROM scans WHERE userId = ? ORDER BY timestamp DESC").all(req.params.uid);
      res.json(scans);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch scans" });
    }
  });

  app.post("/api/scans", (req, res) => {
    const scan = req.body;
    const id = scan.id || crypto.randomUUID();
    console.log(`[Database] Saving scan ${id} for user ${scan.userId}`);
    try {
      const stmt = db.prepare(`
        INSERT INTO scans (
          id, userId, timestamp, bacteriaType, confidence, gramType, shape, tag, 
          bacteriaId, rfid, description, scientificDescription, imageUrl, 
          stainType, magnification, notes, colonyEstimate, riskLevel
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        id,
        scan.userId,
        scan.timestamp,
        scan.bacteriaType,
        scan.confidence,
        scan.gramType,
        scan.shape,
        scan.tag,
        scan.bacteriaId,
        scan.rfid,
        scan.description,
        scan.scientificDescription,
        scan.imageUrl,
        scan.stainType,
        scan.magnification,
        scan.notes,
        scan.colonyEstimate,
        scan.riskLevel
      );
      console.log(`[Database] Scan ${id} saved successfully`);
      res.json({ id });
    } catch (err) {
      console.error("[Database] Error saving scan:", err);
      res.status(500).json({ error: "Failed to save scan" });
    }
  });

  app.delete("/api/scans/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM scans WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete scan" });
    }
  });

  app.patch("/api/scans/:id", (req, res) => {
    const data = req.body;
    const fields = Object.keys(data).map(key => `${key} = ?`).join(", ");
    const values = Object.values(data);
    try {
      db.prepare(`UPDATE scans SET ${fields} WHERE id = ?`).run(...values, req.params.id);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to update scan" });
    }
  });

  // Analysis API - Calls Groq (LLaMA Vision) server-side using the backend API key
  app.post("/api/analyze", async (req, res) => {
    const { imageData, mimeType, customModelId } = req.body;

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ status: "error", message: "GROQ_API_KEY is not configured on the server." });
    }
    if (!imageData) {
      return res.status(400).json({ status: "error", message: "No image data provided." });
    }

    const modelName = customModelId || "meta-llama/llama-4-scout-17b-16e-instruct";

    const prompt = `You are a world-class Microbiologist. Identify the bacteria in this microscopic image.
              
      IDENTIFICATION RULES:
      1. Escherichia coli (E. coli):
         - Visual: PINK, RED, or ORANGE rods (bacilli).
         - Note: If you see any pink/red elongated structures, identify as E. coli.
      
      2. Staphylococcus aureus (S. aureus):
         - Visual: PURPLE, BLUE, or VIOLET spheres (cocci) in clusters.
         - Note: If you see purple/blue clusters of dots, identify as S. aureus.
      
      STRICT INSTRUCTIONS:
      - BE DECISIVE. If the image shows ANY microscopic features, you MUST classify it as either "Escherichia coli" or "Staphylococcus aureus".
      - If you see RODS (even if faint or small), it is Escherichia coli.
      - If you see CLUSTERS of dots, it is Staphylococcus aureus.
      - DO NOT return "error" unless the image is completely unrelated to biology (e.g., a car, a building, a face).
      - If you are unsure but it is a slide, default to "Escherichia coli" if there are any elongated structures.
      
      Return ONLY valid JSON matching this schema:
      {
        "status": "valid",
        "bacteria_type": "Escherichia coli" | "Staphylococcus aureus",
        "confidence": number (0.0 to 1.0),
        "gram_type": "Gram Negative" | "Gram Positive",
        "shape": "Rod" | "Cocci",
        "tag": "Pathogenic" | "Opportunistic" | "Commensal",
        "description": "concise summary",
        "scientific_description": "detailed technical analysis",
        "colony_estimate": number,
        "risk_level": "Low" | "Medium" | "High"
      }
      
      If NOT a microscopic slide return: {"status":"error","message":"PLEASE UPLOAD A VALID MICROSCOPIC SAMPLE"}`;

    // Retry up to 3 times on transient errors
    const maxRetries = 3;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const chatCompletion = await groq.chat.completions.create({
          model: modelName,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType || "image/jpeg"};base64,${imageData}`
                  }
                }
              ]
            }
          ],
          response_format: { type: "json_object" },
          temperature: 0.1,
          max_tokens: 1024
        });
        const text = (chatCompletion.choices[0]?.message?.content || "{}").replace(/```json\n?|```/g, '').trim();
        const parsed = JSON.parse(text);
        if (parsed.status === 'error' && !parsed.message) parsed.message = "TRY A RELEVANT IMAGE";
        return res.json(parsed);
      } catch (err: any) {
        const isRetryable = err?.status === 503 || err?.status === 429;
        if (isRetryable && attempt < maxRetries) {
          console.warn(`[Analyze] Groq ${err.status}, retry ${attempt}/${maxRetries}...`);
          await new Promise(r => setTimeout(r, 2000 * attempt));
          continue;
        }
        console.error("[Analyze] Groq error:", err?.message || err);
        return res.status(500).json({ status: "error", message: err?.message || "Analysis failed" });
      }
    }
  });

  app.get("/api/admin/stats", (req, res) => {
    try {
      const totalUsers = (db.prepare("SELECT COUNT(*) as count FROM users").get() as any).count || 0;
      const totalAnalyses = (db.prepare("SELECT COUNT(*) as count FROM scans").get() as any).count || 0;
      const feedbackCollected = (db.prepare("SELECT COUNT(*) as count FROM scans WHERE feedback IS NOT NULL").get() as any).count || 0;
      const speciesTracked = (db.prepare("SELECT COUNT(DISTINCT bacteriaType) as count FROM scans").get() as any).count || 0;
      
      const speciesDistribution = db.prepare(`
        SELECT bacteriaType as name, COUNT(*) as value 
        FROM scans 
        GROUP BY bacteriaType 
        ORDER BY value DESC 
        LIMIT 10
      `).all() || [];

      const riskDistribution = db.prepare(`
        SELECT riskLevel as name, COUNT(*) as value 
        FROM scans 
        GROUP BY riskLevel
      `).all() || [];

      const last14Days = db.prepare(`
        SELECT date(timestamp) as date, COUNT(*) as count 
        FROM scans 
        WHERE timestamp >= date('now', '-14 days')
        GROUP BY date(timestamp)
        ORDER BY date ASC
      `).all() || [];

      res.json({
        totalUsers,
        totalAnalyses,
        feedbackCollected,
        speciesTracked,
        speciesDistribution,
        riskDistribution,
        last14Days
      });
    } catch (err) {
      console.error("Stats Error:", err);
      res.status(500).json({ error: "Failed to fetch admin stats" });
    }
  });

  app.get("/api/admin/users", (req, res) => {
    try {
      const users = db.prepare(`
        SELECT u.*, (SELECT COUNT(*) FROM scans s WHERE s.userId = u.uid) as analysisCount
        FROM users u
      `).all();
      res.json(users);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch admin users" });
    }
  });

  app.get("/api/admin/analyses", (req, res) => {
    try {
      const analyses = db.prepare(`
        SELECT s.*, 
               COALESCE(u.displayName, 'Unknown User') as userName, 
               COALESCE(u.email, 'N/A') as userEmail
        FROM scans s
        LEFT JOIN users u ON s.userId = u.uid
        ORDER BY s.timestamp DESC
      `).all();
      res.json(analyses);
    } catch (err) {
      console.error("Error fetching admin analyses:", err);
      res.status(500).json({ error: "Failed to fetch admin analyses" });
    }
  });

  app.post("/api/admin/users/:uid/role", (req, res) => {
    const { role } = req.body;
    try {
      db.prepare("UPDATE users SET role = ? WHERE uid = ?").run(role, req.params.uid);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to update user role" });
    }
  });

  app.post("/api/admin/scans/:id/verify", (req, res) => {
    const { bacteriaType, feedback } = req.body;
    try {
      db.prepare("UPDATE scans SET verified = 1, bacteriaType = ?, feedback = ? WHERE id = ?")
        .run(bacteriaType, feedback, req.params.id);
      res.json({ success: true });
    } catch (err) {
      console.error("❌ Verification failed:", err);
      res.status(500).json({ error: "Failed to verify scan" });
    }
  });

  app.get("/api/admin/backup", (req, res) => {
    try {
      const users = db.prepare("SELECT * FROM users").all();
      const scans = db.prepare("SELECT * FROM scans").all();
      
      const backupData = {
        version: "1.0",
        timestamp: new Date().toISOString(),
        tables: {
          users,
          scans
        }
      };
      
      res.json(backupData);
    } catch (err) {
      console.error("❌ Backup failed:", err);
      res.status(500).json({ error: "Failed to generate database backup" });
    }
  });

  app.post("/api/admin/users/:uid/password", async (req, res) => {
    const { password } = req.body;
    const { uid } = req.params;

    if (!password || password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters long" });
    }

    try {
      await admin.auth().updateUser(uid, { password });
      console.log(`✅ Password updated for user: ${uid}`);
      res.json({ success: true });
    } catch (err: any) {
      console.error("❌ Failed to update password:", err);
      
      let errorMessage = err.message || "Failed to update password";
      if (errorMessage.includes("identitytoolkit.googleapis.com")) {
        errorMessage = "Identity Toolkit API is disabled. Please enable it in the Google Cloud Console to manage passwords.";
      }
      
      res.status(500).json({ 
        error: errorMessage,
        rawError: err.message,
        code: err.code
      });
    }
  });

  app.delete("/api/admin/users/:uid", (req, res) => {
    try {
      db.transaction(() => {
        db.prepare("DELETE FROM scans WHERE userId = ?").run(req.params.uid);
        db.prepare("DELETE FROM users WHERE uid = ?").run(req.params.uid);
      })();
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  app.post("/api/admin/scans/:id/verify", (req, res) => {
    const { bacteriaType, feedback } = req.body;
    try {
      db.prepare("UPDATE scans SET bacteriaType = ?, feedback = ?, verified = 1 WHERE id = ?")
        .run(bacteriaType, feedback, req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to verify scan" });
    }
  });

  // Catch-all for API routes to prevent HTML fallback for missing endpoints
  app.all("/api/*", (req, res) => {
    console.warn(`⚠️ API route not found: ${req.method} ${req.url}`);
    res.status(404).json({ 
      error: "API route not found", 
      method: req.method, 
      path: req.url 
    });
  });

  // Global Error Handler for API
  app.use((err: any, req: any, res: any, next: any) => {
    if (req.path.startsWith('/api/')) {
      console.error("❌ Express API Error:", err);
      return res.status(500).json({ 
        error: "Internal Server Error", 
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
      });
    }
    next(err);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log("🚀 Starting in DEVELOPMENT mode...");
    const frontendRoot = path.resolve(__dirname, "../frontend");
    console.log(`📂 Vite root: ${frontendRoot}`);
    const vite = await createViteServer({
      root: frontendRoot,
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("📦 Starting in PRODUCTION mode...");
    const distPath = path.resolve(__dirname, '../frontend/dist');
    
    if (!fs.existsSync(distPath)) {
      console.error("❌ ERROR: 'dist' folder not found! Please run 'npm run build' before 'npm start'.");
    }

    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Production build not found. Please run 'npm run build'.");
      }
    });
  }

  // Bootstrap Admins
  const admins = ['admin@swayam.com', 'projectsswayam@gmail.com'];
  for (const adminEmail of admins) {
    const existing = db.prepare("SELECT * FROM users WHERE email = ?").get(adminEmail) as any;
    if (!existing) {
      db.prepare(`
        INSERT INTO users (uid, email, displayName, institution, role, memberSince)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(`admin-${adminEmail}`, adminEmail, 'SWAYAM Admin', 'SWAYAM Central', 'admin', new Date().toISOString());
      console.log(`✅ Admin user bootstrapped: ${adminEmail}`);
    } else {
      db.prepare("UPDATE users SET role = 'admin' WHERE email = ?").run(adminEmail);
      console.log(`✅ Admin role verified for: ${adminEmail}`);
    }
  }

  app.listen(PORT, "0.0.0.0", async () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
