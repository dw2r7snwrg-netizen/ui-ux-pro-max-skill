// Samo ono što aplikacija koristi. Nakon promjene: npm run vendor
export {initializeApp} from 'firebase/app';
export {initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut, connectAuthEmulator} from 'firebase/auth';
export {initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, getDocFromServer, setDoc, addDoc, updateDoc, deleteDoc, writeBatch, onSnapshot, query, where, serverTimestamp, terminate, clearIndexedDbPersistence, connectFirestoreEmulator} from 'firebase/firestore';
