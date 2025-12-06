import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import { GoogleGenAI, Type } from "@google/genai";

admin.initializeApp();
const db = admin.firestore();

// Helper to get AI client safely. 
// This prevents the function from crashing on boot if the key is missing.
const getAIClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY is not set in functions environment variables.");
  }
  return new GoogleGenAI({ apiKey });
};

// --- 1. Set User Org & Role ---
export const setUserOrgAndRole = functions.https.onCall(async (data, context) => {
  // 1. Validate Input
  const safeData = data || {};
  const { targetUserEmail, orgId, role, isBootstrap } = safeData;

  console.log(`[setUserOrgAndRole] Called for: ${targetUserEmail}, Org: ${orgId}, Role: ${role}, Bootstrap: ${isBootstrap}`);

  // 2. Auth Check
  if (!context.auth) {
    console.error("[setUserOrgAndRole] Unauthenticated request");
    throw new functions.https.HttpsError('unauthenticated', 'User must be logged in.');
  }

  const callerClaims = context.auth.token;

  // 3. Security Check
  // Allow if it is a bootstrap request (creating first org) OR if caller is orgAdmin
  if (isBootstrap === true) {
    console.log(`[setUserOrgAndRole] Bootstrap mode enabled.`);
  } else {
    // Strict checks for non-bootstrap calls
    if (callerClaims.role !== 'orgAdmin') { 
        console.error(`[setUserOrgAndRole] Permission denied: Caller is not orgAdmin`);
        throw new functions.https.HttpsError('permission-denied', 'Only orgAdmin can set roles');
    }
    if (callerClaims.orgId !== orgId) {
       console.error(`[setUserOrgAndRole] Permission denied: Org ID mismatch`);
       throw new functions.https.HttpsError('permission-denied', 'Cannot manage users of another org');
    }
  }

  if (!['orgAdmin', 'teacher', 'student'].includes(role)) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid role specified');
  }

  try {
    // 4. Perform Logic
    console.log(`[setUserOrgAndRole] Fetching user by email: ${targetUserEmail}`);
    const userRecord = await admin.auth().getUserByEmail(targetUserEmail);
    
    console.log(`[setUserOrgAndRole] Setting custom claims for UID: ${userRecord.uid}`);
    // Set custom claims (critical for security rules)
    await admin.auth().setCustomUserClaims(userRecord.uid, { orgId, role });

    console.log(`[setUserOrgAndRole] Updating Firestore...`);
    // Sync to Firestore for UI display
    await db.doc(`organizations/${orgId}/orgUsers/${userRecord.uid}`).set({
      userId: userRecord.uid,
      email: targetUserEmail,
      displayName: userRecord.displayName || '',
      role,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    console.log("[setUserOrgAndRole] Success.");
    return { success: true, uid: userRecord.uid };

  } catch (error: any) {
    console.error("[setUserOrgAndRole] Error:", error);
    // Return explicit error to client
    throw new functions.https.HttpsError('internal', error.message || 'Internal Server Error');
  }
});

// --- 2. Generate Translation ---
export const generateTranslationForAssignment = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Not authenticated');
  
  const { orgId, assignmentId, targetLanguage, targetCountry } = data || {};
  const studentId = context.auth.uid;

  console.log(`[Translation] Req for ${assignmentId} to ${targetLanguage}`);

  // Fetch Assignment
  const assignmentSnap = await db.doc(`organizations/${orgId}/assignments/${assignmentId}`).get();
  if (!assignmentSnap.exists) throw new functions.https.HttpsError('not-found', 'Assignment not found');
  
  const assignment = assignmentSnap.data();
  let sourceText = assignment?.sourceText || "";

  if (assignment?.sourceType === 'image' && !sourceText) {
    sourceText = " [System: The assignment is an image. This text is a placeholder as OCR is not yet connected.] ";
  }

  try {
    const ai = getAIClient();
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
    console.error("Gemini Error:", e);
    throw new functions.https.HttpsError('internal', 'AI Translation failed: ' + e.message);
  }
});

// --- 3. Generate Explanation ---
export const generateExplanationForSelection = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Not authenticated');
  
  const { orgId, assignmentId, sessionId, selectedText, panel, language, country, isRefresh } = data || {};
  const studentId = context.auth.uid;

  console.log(`[Explanation] Req for "${selectedText}"`);

  try {
    const ai = getAIClient();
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
    console.error("Gemini Error:", e);
    throw new functions.https.HttpsError('internal', 'AI Explanation failed: ' + e.message);
  }
});