import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authAdmin, firestoreAdmin } from './_lib/firebaseAdmin';
import { callAIModel } from './_lib/openaiClient';
import admin from 'firebase-admin';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.split('Bearer ')[1];

  try {
    // 1. Verify Auth
    const decodedToken = await authAdmin.verifyIdToken(token);
    const callerClaims = decodedToken; // Claims are on the token object
    const callerOrgId = callerClaims.orgId as string;
    
    const { orgId, assignmentId, targetLanguage, targetCountry } = req.body;
    const studentId = decodedToken.uid; // Assumes caller is the student for the session

    if (callerOrgId !== orgId) {
      return res.status(403).json({ error: 'Permission denied: Org Mismatch' });
    }

    // 2. Fetch Assignment Data
    const assignmentRef = firestoreAdmin.doc(`organizations/${orgId}/assignments/${assignmentId}`);
    const assignmentSnap = await assignmentRef.get();
    
    if (!assignmentSnap.exists) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    const assignmentData = assignmentSnap.data();
    let sourceText = assignmentData?.sourceText || "";

    // Handle Image Source Placeholder
    if (assignmentData?.sourceType === 'image' && !sourceText) {
      sourceText = "[System: The assignment is an image. This text is a placeholder as OCR is not yet connected.]";
    }

    // 3. Call OpenAI
    const systemPrompt = "You are a professional educational translator.";
    const userPrompt = `Translate the following academic text into ${targetLanguage} for a student from ${targetCountry}. Simplify vocabulary slightly for clarity but keep academic rigor. Return ONLY the translated text. Text: ${sourceText}`;

    const translatedText = await callAIModel(systemPrompt, userPrompt, false);

    // 4. Save Session to Firestore
    const sessionId = `${studentId}_${assignmentId}`;
    const sessionRef = firestoreAdmin.doc(`organizations/${orgId}/assignments/${assignmentId}/studentSessions/${sessionId}`);

    await sessionRef.set({
      studentId,
      targetLanguage,
      targetCountry,
      translatedText,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    return res.status(200).json({ translatedText, sessionId });

  } catch (error: any) {
    console.error('API Error:', error);
    return res.status(500).json({ error: error.message });
  }
}