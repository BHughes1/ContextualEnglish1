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
   Create a `.env` file in `functions/` or set config:
   ```bash
   cd functions
   # Create a .env file with:
   # OPENAI_API_KEY=sk-your-key-here
   ```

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
