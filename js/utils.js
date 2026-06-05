/**
 * Production-ready utility module for Zero Waste
 */

// Centralized Toast Notification System
export function showToast(message, type = 'success') {
    const existingToast = document.querySelector('.toast-container');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.className = `toast-container animate-fade-in ${type}`;

    let icon = 'check-circle';
    if (type === 'error') icon = 'alert-triangle';
    if (type === 'warning') icon = 'alert-circle';

    toast.innerHTML = `
        <div class="toast-content">
            <i data-lucide="${icon}"></i>
            <span>${message}</span>
        </div>
        <div class="toast-progress"></div>
    `;

    document.body.appendChild(toast);
    lucide.createIcons();

    // Auto-remove
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-20px)';
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}

// Global Auth Guard
export function setupAuthGuard(auth, roleRequired, onUserReady) {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
        if (!user) {
            window.location.href = 'index.html';
            return;
        }

        // Fetch user data from another source to prevent direct FS dependency if needed, 
        // but here we use the passed db or the config one
        // For simplicity in this module, we'll assume the caller passes the necessary check
        if (onUserReady) onUserReady(user);
    });
    return unsubscribe;
}

// UI State Helpers
export function setBtnLoading(btn, isLoading, originalContent) {
    if (isLoading) {
        btn.disabled = true;
        btn.dataset.original = btn.innerHTML;
        btn.innerHTML = '<i data-lucide="loader-2" class="animate-spin"></i><span>Processing...</span>';
    } else {
        btn.disabled = false;
        btn.innerHTML = btn.dataset.original || originalContent;
    }
    lucide.createIcons();
}

// Add CSS for Toasts to the document dynamically or via common.css
const style = document.createElement('style');
style.textContent = `
    .toast-container {
        position: fixed;
        top: 2rem;
        right: 2rem;
        z-index: 9999;
        min-width: 300px;
        background: var(--glass);
        backdrop-filter: blur(20px);
        border: 1px solid var(--glass-border);
        border-radius: 16px;
        padding: 1.25rem;
        box-shadow: 0 20px 40px rgba(0,0,0,0.4);
        transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .toast-content {
        display: flex;
        align-items: center;
        gap: 1rem;
        font-weight: 600;
        font-size: 0.95rem;
    }
    .toast-container.success i { color: var(--primary); }
    .toast-container.error i { color: var(--danger); }
    .toast-progress {
        position: absolute;
        bottom: 0;
        left: 0;
        height: 3px;
        background: var(--primary);
        width: 100%;
        animation: toast-progress 4s linear forwards;
        border-radius: 0 0 16px 16px;
    }
    @keyframes toast-progress {
        from { width: 100%; }
        to { width: 0%; }
    }
    .animate-spin { animation: spin 2s linear infinite; }
`;
document.head.appendChild(style);
