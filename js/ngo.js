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
    setDoc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const userDisplay = document.getElementById('user-display');
const userAvatar = document.getElementById('user-avatar');
const logoutBtn = document.getElementById('logout-btn');
const ngoDetailsForm = document.getElementById('ngo-details-form');
const availableList = document.getElementById('available-donations-list');
const statsAvailable = document.getElementById('stats-available');
const statsAccepted = document.getElementById('stats-accepted');
const statsFed = document.getElementById('stats-fed');

let userData = null;

onAuthStateChanged(auth, async (user) => {
    if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
            userData = userDoc.data();
            if (userData.role !== 'ngo') {
                window.location.href = '../index.html';
                return;
            }
            if (userDisplay) userDisplay.textContent = userData.fullName;
            if (userAvatar) userAvatar.textContent = userData.fullName.charAt(0).toUpperCase();

            const profileDoc = await getDoc(doc(db, "ngo_profiles", user.uid));
            const onSetupPage = window.location.pathname.includes('ngo-details.html');

            if (profileDoc.exists() && onSetupPage) {
                window.location.href = 'ngo-dashboard.html';
            } else if (!profileDoc.exists() && !onSetupPage) {
                window.location.href = 'ngo-details.html';
            }

            if (availableList) {
                loadAvailableDonations();
                loadNGOStats(user.uid);
            }
        }
    } else {
        window.location.href = '../index.html';
    }
});

if (logoutBtn) logoutBtn.addEventListener('click', () => signOut(auth));

if (ngoDetailsForm) {
    ngoDetailsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = ngoDetailsForm.querySelector('button[type="submit"]');

        setBtnLoading(btn, true);

        const profile = {
            ngoName: document.getElementById('ngo-name').value,
            contactPerson: document.getElementById('ngo-contact').value,
            pickupAvailability: document.getElementById('ngo-pickup').value,
            location: document.getElementById('ngo-location').value,
            uid: auth.currentUser.uid,
            updatedAt: new Date().toISOString()
        };
        try {
            await setDoc(doc(db, "ngo_profiles", auth.currentUser.uid), profile);
            showToast("Profile initialized successfully!");
            window.location.href = 'ngo-dashboard.html';
        } catch (error) {
            showToast(error.message, 'error');
            setBtnLoading(btn, false);
        }
    });
}

function loadAvailableDonations() {
    // We show both 'pending' and those 'accepted' by current NGO
    const q = query(collection(db, "donations"), orderBy("createdAt", "desc"));

    onSnapshot(q, (snapshot) => {
        availableList.innerHTML = '';
        let availCount = 0;

        snapshot.forEach((docSnapshot) => {
            const data = docSnapshot.data();
            const id = docSnapshot.id;

            // Only show pending OR accepted by this specific NGO
            if (data.status !== 'pending' && data.ngoId !== auth.currentUser.uid) return;
            if (data.status === 'distributed') return; // Hide completed ones from main feed

            if (data.status === 'pending') availCount++;

            const card = document.createElement('div');
            card.className = 'donation-card animate-fade-in';

            let actionBtn = '';
            if (data.status === 'pending') {
                actionBtn = `<button class="primary-btn btn-sm" onclick="window.updateStatus('${id}', 'accepted')">Accept & Pickup <i data-lucide="check"></i></button>`;
            } else if (data.status === 'accepted') {
                actionBtn = `<button class="primary-btn btn-sm" style="background: var(--accent);" onclick="window.updateStatus('${id}', 'collected')">Mark as Collected <i data-lucide="truck"></i></button>`;
            } else if (data.status === 'collected') {
                actionBtn = `<button class="primary-btn btn-sm" style="background: var(--success);" onclick="window.updateStatus('${id}', 'distributed')">Confirm Distribution <i data-lucide="heart"></i></button>`;
            }

            card.innerHTML = `
                <div class="card-header">
                    <h3>${data.eventType} at ${data.mahalName || 'Venue'}</h3>
                    <div class="badge-${data.status === 'pending' ? 'pending' : 'active'}" style="padding: 0.2rem 0.5rem; border-radius: 6px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase;">${data.status}</div>
                </div>
                <div style="color: var(--text-sub); font-size: 0.95rem; display: flex; flex-direction: column; gap: 0.5rem;">
                    <div style="display: flex; align-items: center; gap: 0.75rem;"><i data-lucide="utensils" style="width: 16px; color: var(--primary);"></i> <span>${data.foodTypeCategory || data.foodType} (${data.totalKg || data.quantity} kg)</span></div>
                    <div style="display: flex; align-items: center; gap: 0.75rem;"><i data-lucide="map-pin" style="width: 16px; color: var(--primary);"></i> <span>${data.areaCity || data.location}</span></div>
                    <div style="display: flex; align-items: center; gap: 0.75rem;"><i data-lucide="building" style="width: 16px; color: var(--primary);"></i> <span>Venue: ${data.mahalAddress || data.location}</span></div>
                    <div style="display: flex; align-items: center; gap: 0.75rem;"><i data-lucide="user" style="width: 16px; color: var(--primary);"></i> <span>Donor: ${data.donorName}</span></div>
                </div>
                <div class="btn-group">
                    ${actionBtn}
                </div>
            `;
            availableList.appendChild(card);
        });

        if (statsAvailable) statsAvailable.textContent = availCount;

        if (availableList.innerHTML === '') {
            availableList.innerHTML = `
                <div class="empty-state animate-fade-in" style="grid-column: 1/-1;">
                    <i data-lucide="coffee"></i>
                    <p>No active missions. Check back soon!</p>
                </div>
            `;
        }
        lucide.createIcons();
    });
}

function loadNGOStats(uid) {
    const q = query(collection(db, "donations"), where("ngoId", "==", uid));
    onSnapshot(q, (snapshot) => {
        let accepted = 0;
        let fed = 0;
        snapshot.forEach(doc => {
            const data = doc.data();
            accepted++;
            if (data.status === 'distributed') {
                // Try to use new totalKg field, fallback to quantity
                fed += parseInt(data.totalKg || data.quantity || 0);
            }
        });
        if (statsAccepted) statsAccepted.textContent = accepted;
        if (statsFed) statsFed.textContent = fed;
    });
}

window.updateStatus = async (id, newStatus) => {
    if (newStatus === 'collected') {
        openModal('pickup-modal', id);
        return;
    }
    if (newStatus === 'distributed') {
        openModal('dist-modal', id);
        return;
    }

    try {
        const docRef = doc(db, "donations", id);

        // Safety check: Don't allow accepting if already taken
        if (newStatus === 'accepted') {
            const currentDoc = await getDoc(docRef);
            if (currentDoc.exists() && currentDoc.data().status !== 'pending') {
                showToast("Sorry, this donation has already been accepted by another NGO.", "warning");
                return;
            }
        }

        const updateData = { status: newStatus };
        if (newStatus === 'accepted') {
            updateData.ngoId = auth.currentUser.uid;
            updateData.ngoName = userData.fullName;
            updateData.ngoPhone = userData.phone || 'No phone provided'; // Added phone number
            updateData.acceptedAt = new Date().toISOString();
        }

        await updateDoc(docRef, updateData);
        showToast(`Donation ${newStatus}!`);
    } catch (error) {
        console.error("NGO Update Error:", error);
        if (error.code === 'permission-denied') {
            showToast("Permission Denied: Please check Firebase Security Rules.", "error");
        } else {
            showToast("Error: " + error.message, 'error');
        }
    }
};

// Modal Logic
function openModal(modalId, donationId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('hidden');
    if (modalId === 'pickup-modal') document.getElementById('pickup-donation-id').value = donationId;
    if (modalId === 'dist-modal') document.getElementById('dist-donation-id').value = donationId;
}

window.closeModal = (modalId) => {
    document.getElementById(modalId).classList.add('hidden');
};

document.getElementById('pickup-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('pickup-donation-id').value;
    const btn = e.target.querySelector('button');
    setBtnLoading(btn, true);

    const pickupData = {
        volunteerName: document.getElementById('vol-name').value,
        volunteerPhone: document.getElementById('vol-phone').value,
        pickupTimeActual: document.getElementById('pickup-time-conf').value,
        estArrival: document.getElementById('est-arrival').value,
        collectedKg: document.getElementById('collected-kg').value,
        status: 'collected',
        collectedAt: new Date().toISOString()
    };

    try {
        await updateDoc(doc(db, "donations", id), pickupData);
        showToast("Pickup confirmed!");
        closeModal('pickup-modal');
        e.target.reset();
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        setBtnLoading(btn, false);
    }
});

document.getElementById('dist-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('dist-donation-id').value;
    const btn = e.target.querySelector('button');
    setBtnLoading(btn, true);

    const distData = {
        redistributionArea: document.getElementById('dist-area').value,
        beneficiariesCount: document.getElementById('beneficiaries').value,
        beneficiaryType: document.getElementById('beneficiary-type').value,
        distributionTime: document.getElementById('dist-time').value,
        status: 'distributed',
        distributedAt: new Date().toISOString()
    };

    try {
        await updateDoc(doc(db, "donations", id), distData);
        showToast("Impact tracking confirmed! ❤️");
        closeModal('dist-modal');
        e.target.reset();
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        setBtnLoading(btn, false);
    }
});

lucide.createIcons();
