import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyALckcPaF2wzcXAmGgrxaqI05nJAUbT3_Q",
    authDomain: "zero-waste-management-9e5ee.firebaseapp.com",
    projectId: "zero-waste-management-9e5ee",
    storageBucket: "zero-waste-management-9e5ee.firebasestorage.app",
    messagingSenderId: "503569646387",
    appId: "1:503569646387:web:a42ac09a9e082df17af446",
    measurementId: "G-6PPKVN5KHV"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
