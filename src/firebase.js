import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth'

const firebaseConfig = {
  apiKey: 'AIzaSyBfDC15ESir1_niWqUIopsLai8WkiUmtPo',
  authDomain: 'calender-tasks-2028c.firebaseapp.com',
  projectId: 'calender-tasks-2028c',
  storageBucket: 'calender-tasks-2028c.firebasestorage.app',
  messagingSenderId: '383655725608',
  appId: '1:383655725608:web:88ce82211ba97e764bc31d',
  measurementId: 'G-WGKNQVH1CS',
}

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const googleProvider = new GoogleAuthProvider()

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider)
export const logOut = () => signOut(auth)
export { auth, onAuthStateChanged }