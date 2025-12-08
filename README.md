# Contextual English

## Local Development Setup

1. **Install Firebase CLI:**
   ```bash
   npm install -g firebase-tools
   ```

2. **Initialize Project:**
   ```bash
   firebase init
   # Select: Firestore, Functions, Storage, Emulators
   # Use existing project or create new
   # Choose TypeScript for Cloud Functions
   ```

3. **Configure Environment Variables:**

   **Frontend (Vite)** – set these in your hosting provider (e.g., Vercel) or `.env.local`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`

   **Serverless API (Vercel)** – required for the `/api` endpoints that set custom claims:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_PRIVATE_KEY` (paste the private key and replace literal `\n` with real newlines or keep escaped)
   - `API_KEY` (Gemini / Generative AI key)

   **Cloud Functions (Firebase Functions)** – create a `.env` file in `functions/` or set via `firebase functions:config:set`:
   ```bash
   cd functions
   # .env
   API_KEY=sk-your-gemini-key
   ```

   > Note: A `FIREBASE_DATABASE_URL` is **not** required for this project because we use Firestore (not Realtime Database). Only configure it if you add Realtime Database yourself.

4. **Run Emulators & Frontend:**
   
   Open Terminal 1 (Backend):
   ```bash
   firebase emulators:start
   ```

   Open Terminal 2 (Frontend):
   ```bash
   npm run dev 
   # (Assuming Vite/CRA setup)
   ```

5. **Bootstrap Admin User:**
   Since `setUserOrgAndRole` requires an admin to call it, for the *very first* user, you might need to update Firestore directly via the Emulator UI (http://localhost:4000) or write a temporary script to set the custom claims on your specific UID.

## Deployment

```bash
firebase deploy
```
