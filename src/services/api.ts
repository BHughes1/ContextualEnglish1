import { auth } from '../firebase';

export async function callApi(endpoint: string, body: any) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User not authenticated");
  }

  // Ensure we get a fresh token if needed, though usually standard is fine
  const token = await user.getIdToken();
  
  console.log(`[API] Calling ${endpoint}...`);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });

    // Try to parse JSON regardless of status to get error messages
    let data;
    const text = await response.text();
    try {
      data = text ? JSON.parse(text) : {};
    } catch (e) {
      console.error("[API] Failed to parse JSON response:", text);
      throw new Error(`Invalid JSON response from server: ${response.statusText}`);
    }

    if (!response.ok) {
      console.error(`[API] Error ${response.status}:`, data);
      throw new Error(data.error || `Request failed with status ${response.status}`);
    }

    console.log(`[API] Success ${endpoint}`);
    return data;
  } catch (err: any) {
    console.error(`[API] Network or Logic Error for ${endpoint}:`, err);
    throw err; // Re-throw so UI can handle it
  }
}