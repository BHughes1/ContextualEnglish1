import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authAdmin, firestoreAdmin } from './_lib/firebaseAdmin';
import admin from 'firebase-admin';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.split('Bearer ')[1];

  try {
    // 1. Verify Caller
    const decodedToken = await authAdmin.verifyIdToken(token);
    const callerUid = decodedToken.uid;
    
    // Parse body safely
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const { targetUserEmail, orgId, role, isBootstrap } = body;

    console.log(`[setUserOrgAndRole] Req: ${targetUserEmail} -> ${role} in ${orgId} (Bootstrap: ${isBootstrap})`);

    if (!targetUserEmail || !orgId || !role) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // 2. Authorization Check
    if (isBootstrap) {
      console.log(`[setUserOrgAndRole] Bootstrap allowed for ${callerUid}`);
      // In production, consider validating an invite code or limiting creation rate
    } else {
      const callerUser = await authAdmin.getUser(callerUid);
      const callerClaims = callerUser.customClaims || {};

      if (callerClaims.role !== 'orgAdmin') {
        return res.status(403).json({ error: 'Permission denied: Caller is not orgAdmin' });
      }
      if (callerClaims.orgId !== orgId) {
        return res.status(403).json({ error: 'Permission denied: Org ID mismatch' });
      }
    }

    if (!['orgAdmin', 'teacher', 'student'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified' });
    }

    // 3. Find Target User
    const targetUser = await authAdmin.getUserByEmail(targetUserEmail);

    // 4. Set Custom Claims
    await authAdmin.setCustomUserClaims(targetUser.uid, { orgId, role });

    // 5. Update Firestore
    await firestoreAdmin.doc(`organizations/${orgId}/orgUsers/${targetUser.uid}`).set({
      userId: targetUser.uid,
      email: targetUserEmail,
      displayName: targetUser.displayName || '',
      role,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    return res.status(200).json({ success: true, uid: targetUser.uid });

  } catch (error: any) {
    console.error('[setUserOrgAndRole] Error:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
}