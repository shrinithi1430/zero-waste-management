import { auth, db } from './firebase-config.js';
import { showToast, setBtnLoading } from './utils.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
    collection,
    query,
    where,
    onSnapshot,
    orderBy,
    getDoc,
    doc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const statsDonations = document.getElementById('stats-donations');
const statsSaved = document.getElementById('stats-saved');
const statsNgos = document.getElementById('stats-ngos');
const approvalList = document.getElementById('approval-list');
const allDonationsList = document.getElementById('all-donations-list');
const logoutBtn = document.getElementById('logout-btn');

onAuthStateChanged(auth, async (user) => {
    const isLocalAdmin = localStorage.getItem('admin_session') === 'true';

    if (user) {
        if (user.email === "admin@gmail.com") {
            loadAdminData();
            return;
        }

        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists() && userDoc.data().role === 'admin') {
            loadAdminData();
        } else {
            window.location.href = '../index.html';
        }
    } else if (isLocalAdmin) {
        // Fallback for local session if Firebase Auth is still initializing
        loadAdminData();
    } else {
        window.location.href = '../index.html';
    }
});

if (logoutBtn) logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('admin_session');
    signOut(auth);
});

function loadAdminData() {
    // System Stats
    onSnapshot(collection(db, "donations"), (snapshot) => {
        const statsWaste = document.getElementById('stats-waste');
        statsDonations.textContent = snapshot.size;
        let fed = 0;
        let totalWasteKg = 0;

        snapshot.forEach(doc => {
            const data = doc.data();
            // Count beneficiaries if available, otherwise fallback to quantity
            if (data.status === 'distributed') {
                fed += parseInt(data.beneficiariesCount || data.quantity || 0);
                totalWasteKg += parseFloat(data.collectedKg || data.totalKg || 0);
            }
        });
        statsSaved.textContent = fed.toLocaleString();
        if (statsWaste) statsWaste.textContent = totalWasteKg.toFixed(1);
    });

    onSnapshot(collection(db, "ngo_profiles"), (snapshot) => {
        statsNgos.textContent = snapshot.size;
    });

    // Detailed Donation Tracker
    const tableBody = document.getElementById('admin-table-body');
    onSnapshot(query(collection(db, "donations"), orderBy("createdAt", "desc")), (snapshot) => {
        if (!tableBody) return;
        tableBody.innerHTML = '';

        if (snapshot.empty) {
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 3rem; color: var(--text-muted);">No donations detected in system.</td></tr>`;
            return;
        }

        snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const tr = document.createElement('tr');

            tr.innerHTML = `
                <td>
                    <div style="font-weight: 700; color: var(--text-white); font-size: 0.95rem;">${data.eventType}</div>
                    <div style="font-size: 0.8rem; color: var(--text-muted);">${new Date(data.createdAt).toLocaleDateString()}</div>
                </td>
                <td>
                    <div style="font-weight: 600;">${data.mahalName || 'Venue'}</div>
                    <div style="font-size: 0.8rem; color: var(--primary);">${data.donorName}</div>
                </td>
                <td>
                    <span class="badge ${getStatusBadgeClass(data.status)}">${data.status}</span>
                </td>
                <td>
                    ${data.ngoName ? `
                        <div style="font-weight: 700; font-size: 0.9rem;">${data.ngoName}</div>
                        <div style="font-size: 0.8rem; color: var(--accent);"><i data-lucide="user" style="width: 10px;"></i> ${data.volunteerName || 'Not assigned'}</div>
                    ` : '<span style="color: var(--text-muted);">Awaiting Assignment</span>'}
                </td>
                <td>
                    ${data.collectedAt ? `
                        <div style="font-weight: 700;">${data.collectedKg || data.totalKg} kg</div>
                        <div style="font-size: 0.8rem; color: var(--text-muted);">Time: ${data.pickupTimeActual}</div>
                    ` : '<i data-lucide="clock" style="width: 14px; color: var(--warning);"></i>'}
                </td>
                <td>
                    ${data.distributedAt ? `
                        <div style="color: #4ade80; font-weight: 700; font-size: 0.95rem;">${data.beneficiariesCount} People Fed</div>
                        <div style="font-size: 0.8rem; color: var(--text-muted);">${data.redistributionArea}</div>
                    ` : `<span style="color: var(--text-muted);">Process: ${getDonationProgress(data.status)}%</span>`}
                </td>
            `;
            tableBody.appendChild(tr);
        });
        lucide.createIcons();
    });
}

function getDonationProgress(status) {
    switch (status) {
        case 'pending': return 25;
        case 'accepted': return 50;
        case 'collected': return 75;
        case 'distributed': return 100;
        default: return 0;
    }
}

function getStatusBadgeClass(status) {
    if (status === 'pending') return 'badge-pending';
    if (status === 'distributed') return 'badge-active'; // Or create a special one
    return 'badge-active';
}

lucide.createIcons();
