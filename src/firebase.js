import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBfDC15ESir1_niWqUIopsLai8WkiUmtPo',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'calender-tasks-2028c.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'calender-tasks-2028c',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'calender-tasks-2028c.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '383655725608',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:383655725608:web:88ce82211ba97e764bc31d',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-WGKNQVH1CS',
}

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const googleProvider = new GoogleAuthProvider()

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider)
export const logOut = () => signOut(auth)
export { auth, onAuthStateChanged }