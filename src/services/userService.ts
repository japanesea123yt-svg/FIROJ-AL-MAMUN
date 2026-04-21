import { doc, getDoc, setDoc, updateDoc, increment, collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/src/lib/firebase";

export async function getUserProfile(userId: string) {
  const docRef = doc(db, "users", userId);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    return docSnap.data();
  }
  return null;
}

export async function ensureUserProfile(userId: string, email: string, displayName: string) {
  const docRef = doc(db, "users", userId);
  const docSnap = await getDoc(docRef);
  
  if (!docSnap.exists()) {
    const newUser = {
      userId,
      email,
      displayName,
      freeWordsUsed: 0,
      totalWordsGenerated: 0,
      isAdmin: email === "sinhakhatun752@gmail.com", // Bootstrap admin
      createdAt: serverTimestamp(),
    };
    await setDoc(docRef, newUser);
    return newUser;
  }
  return docSnap.data();
}

export async function logUsage(userId: string, text: string, wordCount: number, language: string, voice: string, emotion: string) {
  const userRef = doc(db, "users", userId);
  
  // Create usage log
  const usageRef = collection(db, "users", userId, "usage");
  await addDoc(usageRef, {
    text: text.substring(0, 100), // Only store first 100 chars for privacy/storage
    wordCount,
    language,
    voice,
    emotion,
    createdAt: serverTimestamp(),
  });

  // Update user counts
  await updateDoc(userRef, {
    freeWordsUsed: increment(wordCount),
    totalWordsGenerated: increment(wordCount),
  });
}
