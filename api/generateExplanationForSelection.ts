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
    const callerClaims = decodedToken;
    const { orgId, assignmentId, sessionId, selectedText, panel, language, country, isRefresh } = req.body;
    const studentId = decodedToken.uid;

    if (callerClaims.orgId !== orgId) {
      return res.status(403).json({ error: 'Permission denied: Org Mismatch' });
    }

    // 2. Call OpenAI
    const systemPrompt = `You are a culturally aware tutor for a student from ${country} speaking ${language}. 
    The student highlighted text from the "${panel}" version of their coursework.
    Provide the output in JSON format with keys: "explanationText" and "metaphors" (array of strings).`;

    const userPrompt = `Selected Text: "${selectedText}"
    
    Tasks:
    1. Explain the selected text clearly in ${language}.
    2. Provide 1-2 metaphors or analogies using ${country} culture (food, geography, traditions, etc).
    3. Be encouraging and educational.`;

    const jsonStr = await callAIModel(systemPrompt, userPrompt, true);
    let result;
    try {
      result = JSON.parse(jsonStr);
    } catch (e) {
      console.error("Failed to parse JSON from AI", jsonStr);
      result = { explanationText: jsonStr, metaphors: [] };
    }

    // 3. Store Explanation
    const explanationsColl = firestoreAdmin.collection(`organizations/${orgId}/assignments/${assignmentId}/studentSessions/${sessionId}/explanations`);
    
    const docRef = await explanationsColl.add({
      studentId,
      panel,
      selectedText,
      language,
      country,
      explanationText: result.explanationText,
      metaphors: result.metaphors || [],
      refreshIndex: isRefresh ? admin.firestore.FieldValue.increment(1) : 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return res.status(200).json({ 
      ...result, 
      explanationId: docRef.id 
    });

  } catch (error: any) {
    console.error('API Error:', error);
    return res.status(500).json({ error: error.message });
  }
}