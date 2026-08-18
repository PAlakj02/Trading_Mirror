import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Public web config -- safe to ship in client code. Real protection comes from
// Firestore security rules (each user can only read/write their own session doc),
// not from keeping these values secret.
const firebaseConfig = {
  apiKey: 'AIzaSyCWvA9WRKGbVtcUUiqwQm-ORZMtSRRtLUs',
  authDomain: 'tradingmirror-6ada6.firebaseapp.com',
  projectId: 'tradingmirror-6ada6',
  storageBucket: 'tradingmirror-6ada6.firebasestorage.app',
  messagingSenderId: '565378207899',
  appId: '1:565378207899:web:8c1ae4677f93ee44f0763e',
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
