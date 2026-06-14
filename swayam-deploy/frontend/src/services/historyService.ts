import { 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  orderBy, 
  doc, 
  setDoc, 
  getDoc,
  onSnapshot,
  deleteDoc
} from "firebase/firestore";
import { db, auth } from "../firebase";
import { ScanResult, UserProfile } from "../types";

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const historyService = {
  async saveScan(scan: Omit<ScanResult, 'id'>): Promise<string> {
    try {
      const response = await fetch('/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scan)
      });
      const data = await response.json();
      return data.id;
    } catch (error) {
      console.error("Failed to save scan to SQLite:", error);
      throw error;
    }
  },

  async getHistory(userId: string): Promise<ScanResult[]> {
    try {
      const response = await fetch(`/api/scans/${userId}`);
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`API Error (${response.status}) at /api/scans/${userId}:`, errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`Failed to fetch history from SQLite for user ${userId}:`, error);
      if (error instanceof TypeError && error.message === 'Failed to fetch') {
        console.error("This is a network error. Possible causes: Server down, CORS, or request blocked.");
      }
      // Check if server is reachable
      fetch('/api/health').then(r => console.log("Health check response:", r.status)).catch((err) => console.error("Server appears to be DOWN:", err));
      return [];
    }
  },

  subscribeToHistory(userId: string, callback: (scans: ScanResult[]) => void) {
    // SQLite doesn't support native real-time listeners.
    // We'll use polling as a fallback for the "onSnapshot" behavior.
    const fetchHistory = async () => {
      const scans = await this.getHistory(userId);
      callback(scans);
    };

    fetchHistory();
    const interval = setInterval(fetchHistory, 5000); // Poll every 5 seconds
    
    return () => clearInterval(interval);
  },

  async deleteScan(scanId: string) {
    try {
      await fetch(`/api/scans/${scanId}`, { method: 'DELETE' });
    } catch (error) {
      console.error("Failed to delete scan from SQLite:", error);
      throw error;
    }
  },

  async updateScan(scanId: string, data: Partial<ScanResult>) {
    try {
      await fetch(`/api/scans/${scanId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error("Failed to update scan in SQLite:", error);
      throw error;
    }
  }
};

export const userService = {
  async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const response = await fetch(`/api/profile/${userId}`);
      return await response.json();
    } catch (error) {
      console.error("Failed to fetch profile from SQLite:", error);
      return null;
    }
  },

  async saveUserProfile(profile: UserProfile) {
    try {
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
      });
    } catch (error) {
      console.error("Failed to save profile to SQLite:", error);
      throw error;
    }
  }
};
