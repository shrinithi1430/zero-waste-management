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
    doc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const userDisplay = document.getElementById('user-display');
const userAvatar = document.getElementById('user-avatar');
const logoutBtn = document.getElementById('logout-btn');
const donorList = document.getElementById('donor-donations-list');
const donationForm = document.getElementById('donation-form');

// Multi-step form logic
const formSteps = document.querySelectorAll('.form-step');
const nextBtns = document.querySelectorAll('.next-step');
const prevBtns = document.querySelectorAll('.prev-step');
const stepIndicators = document.querySelectorAll('.step-item');
let currentStep = 0;

function updateFormSteps() {
    formSteps.forEach((step, index) => {
        step.classList.toggle('active', index === currentStep);
    });

    stepIndicators.forEach((indicator, index) => {
        indicator.classList.toggle('active', index === currentStep);
        indicator.classList.toggle('completed', index < currentStep);
    });

    // Reset icons for new elements
    lucide.createIcons();
}

nextBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Simple validation for current step
        const inputs = formSteps[currentStep].querySelectorAll('input[required], select[required]');
        let valid = true;
        inputs.forEach(input => {
            if (!input.value) {
                input.reportValidity();
                valid = false;
            }
        });

        if (valid && currentStep < formSteps.length - 1) {
            currentStep++;
            updateFormSteps();
        }
    });
});

prevBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (currentStep > 0) {
            currentStep--;
            updateFormSteps();
        }
    });
});

// Conditional Hotel Details
const preparedBySelect = document.getElementById('prepared-by');
const hotelDetailsSection = document.getElementById('hotel-details');

if (preparedBySelect) {
    preparedBySelect.addEventListener('change', (e) => {
        if (e.target.value === 'Hotel/Restaurant') {
            hotelDetailsSection.classList.remove('hidden');
            hotelDetailsSection.querySelectorAll('input').forEach(i => i.required = true);
        } else {
            hotelDetailsSection.classList.add('hidden');
            hotelDetailsSection.querySelectorAll('input').forEach(i => i.required = false);
        }
    });
}

let userData = null;

onAuthStateChanged(auth, async (user) => {
    if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
            userData = userDoc.data();
            if (userData.role !== 'donor') {
                window.location.href = '../index.html';
                return;
            }
            if (userDisplay) userDisplay.textContent = userData.fullName;
            if (userAvatar) userAvatar.textContent = userData.fullName.charAt(0).toUpperCase();
            loadDonorData(user.uid);
            updateFormSteps(); // Initialize form steps
        }
    } else {
        window.location.href = '../index.html';
    }
});

if (logoutBtn) logoutBtn.addEventListener('click', () => signOut(auth));

function loadDonorData(uid) {
    // Removed orderBy to avoid missing index errors. We will sort in memory.
    const q = query(collection(db, "donations"), where("donorId", "==", uid));

    onSnapshot(q, (snapshot) => {
        if (snapshot.empty) {
            donorList.innerHTML = `
                <div class="empty-state animate-fade-in">
                    <i data-lucide="package-open"></i>
                    <p>No active donations found. Start by filling the form above.</p>
                </div>
            `;
            lucide.createIcons();
            return;
        }

        donorList.innerHTML = '';

        // Sort in memory to avoid index requirement
        const sortedDocs = snapshot.docs.sort((a, b) => {
            return new Date(b.data().createdAt) - new Date(a.data().createdAt);
        });

        sortedDocs.forEach((docSnap) => {
            const data = docSnap.data();
            const card = document.createElement('div');
            card.className = 'donation-card animate-fade-in';

            card.innerHTML = `
                <div class="card-header">
                    <div style="display: flex; flex-direction: column; gap: 0.2rem;">
                        <h4 style="margin: 0;">${data.mahalName || data.eventType || 'Donation'}</h4>
                        <span style="font-size: 0.75rem; color: var(--text-muted);">${new Date(data.createdAt).toLocaleString()}</span>
                    </div>
                    <span class="status-badge status-${data.status}">
                        <i data-lucide="${getStatusIcon(data.status)}"></i>
                        ${data.status}
                    </span>
                </div>
                <div class="card-info">
                    <div style="margin-bottom: 0.5rem; color: var(--text-white); font-weight: 600;">${data.eventType} Event</div>
                    <div><i data-lucide="utensils" style="width: 14px; color: var(--primary);"></i> <span>${data.foodTypeCategory || data.foodType || 'Food'} (${data.totalKg || data.quantity || 0} kg)</span></div>
                    <div><i data-lucide="map-pin" style="width: 14px; color: var(--primary);"></i> <span>${data.areaCity || data.location || 'Unknown'}</span></div>
                    
                    <div class="donation-timeline">
                        <div class="timeline-event ${data.status === 'pending' ? 'active' : ''}">
                            <span style="font-size: 0.8rem; font-weight: 700;">Broadcasted</span>
                        </div>
                        ${data.status !== 'pending' && data.ngoName ? `
                            <div class="timeline-event ${data.status === 'accepted' ? 'active' : ''}">
                                <div style="display: flex; justify-content: space-between; align-items: flex-start; width: 100%;">
                                    <div>
                                        <span style="font-size: 0.8rem; font-weight: 700;">NGO Accepted</span>
                                        <div style="font-size: 0.75rem; color: var(--primary); font-weight: 600;">${data.ngoName}</div>
                                        ${data.ngoPhone ? `<div style="font-size: 0.7rem; color: var(--text-muted);"><i data-lucide="phone" style="width: 10px;"></i> ${data.ngoPhone}</div>` : ''}
                                    </div>
                                </div>
                            </div>
                        ` : ''}
                        ${data.status === 'collected' || data.status === 'distributed' ? `
                            <div class="timeline-event ${data.status === 'collected' ? 'active' : ''}">
                                <span style="font-size: 0.8rem; font-weight: 700;">Picked Up</span>
                            </div>
                        ` : ''}
                        ${data.status === 'distributed' ? `
                            <div class="timeline-event active">
                                <span style="font-size: 0.8rem; font-weight: 700;">Distributed</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
            donorList.appendChild(card);
        });
        lucide.createIcons();
    }, (error) => {
        console.error("Firestore loading error:", error);
        showToast("Error loading donations: " + error.message, "error");
    });
}

function getStatusIcon(status) {
    switch (status) {
        case 'pending': return 'clock';
        case 'accepted': return 'check-circle';
        case 'collected': return 'truck';
        case 'distributed': return 'heart';
        default: return 'help-circle';
    }
}

// Add the donation form listener if it exists
if (donationForm) {
    donationForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Final validation for Step 3 checkboxes
        const consents = [
            'consent-safe', 'consent-hygienic', 'consent-liability', 'consent-permit'
        ];
        for (const id of consents) {
            const el = document.getElementById(id);
            if (el && !el.checked) {
                showToast("Please agree to all declarations", "warning");
                return;
            }
        }

        const btn = donationForm.querySelector('button[type="submit"]');
        setBtnLoading(btn, true);

        try {
            const donationData = {
                donorId: auth.currentUser.uid,
                donorName: userData ? userData.fullName : 'Anonymous',

                // Step 1: Donor / Function Details
                mahalName: document.getElementById('mahal-name').value,
                eventType: document.getElementById('event-type').value,
                organizerName: document.getElementById('organizer-name').value,
                contactPerson: document.getElementById('contact-person').value,
                primaryPhone: document.getElementById('primary-phone').value,
                altPhone: document.getElementById('alt-phone').value,
                email: document.getElementById('donor-email').value,
                areaCity: document.getElementById('area-city').value,
                location: document.getElementById('mahal-address').value, // Legacy compatibility
                mahalAddress: document.getElementById('mahal-address').value,
                landmark: document.getElementById('landmark').value,

                // Step 2: Food Details
                foodType: document.getElementById('food-type-category').value, // Legacy compatibility
                foodTypeCategory: document.getElementById('food-type-category').value,
                vegQuantity: document.getElementById('veg-quantity').value || 0,
                nonvegQuantity: document.getElementById('nonveg-quantity').value || 0,
                quantity: document.getElementById('total-kg').value || 0, // Legacy mapping
                totalKg: document.getElementById('total-kg').value || 0,
                cookedTime: document.getElementById('cooked-time').value,
                serviceEndTime: document.getElementById('service-end-time').value,
                preparedBy: document.getElementById('prepared-by').value,

                // Hotel Details
                hotelName: document.getElementById('hotel-name').value || '',
                hotelAddress: document.getElementById('hotel-address').value || '',
                hotelContact: document.getElementById('hotel-contact').value || '',
                hotelPhone: document.getElementById('hotel-phone').value || '',

                // Packing
                isHygienic: document.getElementById('hygienic').checked,
                isPacked: document.getElementById('packed').checked,
                hasContainers: document.getElementById('containers').checked,

                // Pickup
                preferredPickupTime: document.getElementById('pickup-time').value,
                isImmediate: document.getElementById('immediate-pickup').value,

                status: 'pending',
                createdAt: new Date().toISOString()
            };

            const { addDoc } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
            await addDoc(collection(db, "donations"), donationData);

            donationForm.reset();
            currentStep = 0;
            updateFormSteps();
            showToast("🎉 Donation broadcasted successfully!");
        } catch (error) {
            console.error("Submission Error:", error);
            showToast("Error: " + error.message, 'error');
        } finally {
            setBtnLoading(btn, false);
        }
    });
}

lucide.createIcons();
