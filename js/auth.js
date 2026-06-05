import { auth, db } from './firebase-config.js';
import { showToast, setBtnLoading } from './utils.js';
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
    doc,
    setDoc,
    getDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const toggleLogin = document.getElementById('toggle-login');
const toggleRegister = document.getElementById('toggle-register');

// Auth Toggles
if (toggleLogin && toggleRegister) {
    toggleLogin.addEventListener('click', () => {
        toggleLogin.classList.add('active-toggle');
        toggleRegister.classList.remove('active-toggle');
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
    });

    toggleRegister.addEventListener('click', () => {
        toggleRegister.classList.add('active-toggle');
        toggleLogin.classList.remove('active-toggle');
        registerForm.classList.remove('hidden');
        loginForm.classList.add('hidden');
    });
}

// Login
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = loginForm.querySelector('button[type="submit"]');
        const email = loginForm.querySelector('input[type="email"]').value;
        const password = loginForm.querySelector('input[type="password"]').value;

        setBtnLoading(btn, true);

        if (email === "nithishri96@gmail.com" && password === "123456") {
            try {
                await signInWithEmailAndPassword(auth, email, password);
                showToast("Admin session initialized...");
                window.location.href = 'admin.html';
                return;
            } catch (e) {
                // If the user doesn't exist in Firebase yet, we still allow redirect to admin
                // as requested by the manual flow, but real Firebase sign-in is better.
                showToast("Admin credentials accepted (Local).", "warning");
                localStorage.setItem('admin_session', 'true');
                window.location.href = 'admin.html';
                return;
            }
        }

        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            showToast("Welcome back! Redirecting...");
            await redirectUser(userCredential.user.uid);
        } catch (error) {
            console.error("Login Error:", error);
            if (error.code === 'auth/user-not-found') {
                showToast("No account found with this email.", 'error');
            } else if (error.code === 'auth/wrong-password') {
                showToast("Incorrect password. Please try again.", 'error');
            } else {
                showToast(error.message, 'error');
            }
        } finally {
            setBtnLoading(btn, false);
        }
    });
}

// Register
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = registerForm.querySelector('button[type="submit"]');
        const inputs = registerForm.querySelectorAll('input');
        const fullName = inputs[0].value;
        const email = inputs[1].value;
        const phone = inputs[2].value;
        const address = inputs[3].value;
        const role = document.getElementById('role-select').value;
        const password = inputs[4].value;

        if (!role) {
            showToast("Please select a role", 'warning');
            return;
        }

        setBtnLoading(btn, true);
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            try {
                await setDoc(doc(db, "users", user.uid), {
                    uid: user.uid,
                    fullName,
                    email,
                    phone,
                    address,
                    role,
                    status: 'approved',
                    createdAt: new Date().toISOString()
                });
                showToast("Account created successfully!");
                if (role === 'donor') window.location.href = 'donor.html';
                else if (role === 'ngo') window.location.href = 'ngo-details.html';
            } catch (firestoreError) {
                console.error("Firestore Error:", firestoreError);
                if (firestoreError.code === 'permission-denied') {
                    showToast("Registration Error: Please check your Firestore Security Rules.", 'error');
                } else {
                    showToast("Profile Creation Error: " + firestoreError.message, 'error');
                }
                setBtnLoading(btn, false);
            }
        } catch (error) {
            console.error("Auth Error:", error);
            showToast(error.message, 'error');
            setBtnLoading(btn, false);
        }
    });
}

async function redirectUser(uid) {
    try {
        // Small delay to allow Firebase auth token to propagate
        await new Promise(resolve => setTimeout(resolve, 800));
        const userDoc = await getDoc(doc(db, "users", uid));

        if (userDoc.exists()) {
            const data = userDoc.data();
            console.log("User role:", data.role);

            if (data.role === 'admin') {
                window.location.href = 'admin.html';
                return;
            }

            if (data.role === 'donor') window.location.href = 'donor.html';
            else if (data.role === 'ngo') window.location.href = 'ngo-details.html';
        } else {
            console.error("User profile document missing for UID:", uid);
            showToast("Session Error: Profile not found in database. Please register again.", "error");
        }
    } catch (e) {
        console.error("Redirect logic failed:", e);
        if (e.code === 'permission-denied') {
            showToast("Session Error: Insufficient permissions to read profile.", "error");
        } else {
            showToast("Error loading profile: " + e.message, "error");
        }
    }
}

// Global Auth Check (Disabled redirection on page load for "No Auto-Login" requirement)
onAuthStateChanged(auth, (user) => {
    // Only used for icon initialization or local state, no automatic redirection
});

lucide.createIcons();
