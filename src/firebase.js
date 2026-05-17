// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCDXwnOX3remvrQa3pUGCnVugJ76ZzYTOs",
  authDomain: "dts-after-school.firebaseapp.com",
  projectId: "dts-after-school",
  storageBucket: "dts-after-school.firebasestorage.app",
  messagingSenderId: "548146978205",
  appId: "1:548146978205:web:30d0d2e06b17c9c53ce374"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);