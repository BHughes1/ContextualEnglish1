import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import { GoogleGenAI, Type } from "@google/genai";

admin.initializeApp();
const db = admin.firestore();

// Initialize Gemini Client
// API_KEY must be set in functions/.env
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- 1. Set User Org & Role ---
export const setUserOrgAndRole = functions.https.onCall(async (request: any) => {
  const { data, auth } = request;
  
  // Check auth
  if (!auth) throw new functions.https.HttpsError('unauthenticated', 'Not authenticated');

  const callerClaims = auth.token;
  
  // Security: Only allow if orgAdmin OR if it's a bootstrap request (for demo purposes)
  if (callerClaims.role !== 'orgAdmin' && !data.isBootstrap) { 
      throw new functions.https.HttpsError('permission-denied', 'Only orgAdmin can set roles');
  }
  
  // If strict mode, ensure orgId matches
  if (!data.isBootstrap && callerClaims.orgId !== data.orgId) {
     throw new functions.https.HttpsError('permission-denied', 'Cannot manage users of another org');
  }

  const { targetUserEmail, orgId, role } = data;
  if (!['orgAdmin', 'teacher', 'student'].includes(role)) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid role');
  }

  try {
    const userRecord = await admin.auth().getUserByEmail(targetUserEmail);
    await admin.auth().setCustomUserClaims(userRecord.uid, { orgId, role });

    // Update Firestore
    await db.doc(`organizations/${orgId}/orgUsers/${userRecord.uid}`).set({
      userId: userRecord.uid,
      email: targetUserEmail,
      displayName: userRecord.displayName || '',
      role,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    return { success: true, uid: userRecord.uid };
  } catch (error: any) {
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// --- 2. Generate Translation ---
export const generateTranslationForAssignment = functions.https.onCall(async (request: any) => {
  const { data, auth } = request;
  
  if (!auth) throw new functions.https.HttpsError('unauthenticated', 'Not authenticated');
  
  const { orgId, assignmentId, targetLanguage, targetCountry } = data;
  const studentId = auth.uid;
  
  // Verify Org Match
  if (auth.token.orgId !== orgId) throw new functions.https.HttpsError('permission-denied', 'Org mismatch');

  // Fetch Assignment
  const assignmentSnap = await db.doc(`organizations/${orgId}/assignments/${assignmentId}`).get();
  if (!assignmentSnap.exists) throw new functions.https.HttpsError('not-found', 'Assignment not found');
  
  const assignment = assignmentSnap.data();
  let sourceText = assignment?.sourceText || "";

  if (assignment?.sourceType === 'image' && !sourceText) {
    sourceText = " [System: The assignment is an image. This text is a placeholder as OCR is not yet connected.] ";
  }

  if (!sourceText) throw new functions.https.HttpsError('failed-precondition', 'No text to translate');

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Translate the following academic text into ${targetLanguage} for a student from ${targetCountry}. Simplify vocabulary slightly for clarity but keep academic rigor. Return ONLY the translated text. Text: ${sourceText}`,
      config: {
        systemInstruction: "You are a professional educational translator.",
      }
    });

    const translatedText = response.text || "";

    // Store in Session
    const sessionId = `${studentId}_${assignmentId}`;
    const sessionRef = db.doc(`organizations/${orgId}/assignments/${assignmentId}/studentSessions/${sessionId}`);
    
    await sessionRef.set({
      studentId,
      targetLanguage,
      targetCountry,
      translatedText,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    return { translatedText, sessionId };
  } catch (e: any) {
    console.error("Gemini Error", e);
    throw new functions.https.HttpsError('internal', 'AI Translation failed');
  }
});

// --- 3. Generate Explanation ---
export const generateExplanationForSelection = functions.https.onCall(async (request: any) => {
  const { data, auth } = request;
  
  if (!auth) throw new functions.https.HttpsError('unauthenticated', 'Not authenticated');
  
  const { orgId, assignmentId, sessionId, selectedText, panel, language, country, isRefresh } = data;
  const studentId = auth.uid;

  if (auth.token.orgId !== orgId) throw new functions.https.HttpsError('permission-denied', 'Org mismatch');

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Selected Text: "${selectedText}"`,
      config: {
        systemInstruction: `You are a culturally aware tutor for a student from ${country} speaking ${language}. 
        The student highlighted text from the "${panel}" version of their coursework.
        1. Explain the selected text clearly in ${language}.
        2. Provide 1-2 metaphors or analogies using ${country} culture (food, geography, traditions, etc).
        3. Be encouraging and educational.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanationText: { type: Type.STRING },
            metaphors: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });

    const jsonStr = response.text || "{}";
    const result = JSON.parse(jsonStr);

    // Store Explanation
    const explanationsColl = db.collection(`organizations/${orgId}/assignments/${assignmentId}/studentSessions/${sessionId}/explanations`);
    await explanationsColl.add({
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

    return result;

  } catch (e: any) {
    console.error("Gemini Error", e);
    throw new functions.https.HttpsError('internal', 'AI Explanation failed');
  }
});