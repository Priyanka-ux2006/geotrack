import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDuiRp4a9Kw8TIGKnvqTHtr9sH5fRMO2H4",
  authDomain: "test1-eb250.firebaseapp.com",
  projectId: "test1-eb250",
  storageBucket: "test1-eb250.firebasestorage.app",
  messagingSenderId: "51521949137",
  appId: "1:51521949137:web:30c6ee0a6d317a5e57a4f0",
  measurementId: "G-FX5VN4FWMW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let analytics = null;
isSupported()
  .then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  })
  .catch(() => {
    // Analytics not supported in this environment
  });

export { app, db, analytics, firebaseConfig };
