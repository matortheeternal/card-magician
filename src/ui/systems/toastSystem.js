import { esc, escapeHTML } from '../../shared/htmlUtils.js';

const L = localize('toast-system');
const DEFAULT_DURATION = 3500;
const FADE_MS = 220;

const ICONS = {
    primary: 'info-circle',
    success: 'check-circle',
    warning: 'exclamation-triangle',
    danger: 'exclamation-circle'
};

function getStack() {
    const existing = document.querySelector('.cm-toast-stack');
    if (existing) return existing;
    const stack = document.createElement('div');
    stack.className = 'cm-toast-stack';
    stack.setAttribute('aria-live', 'polite');
    document.body.append(stack);
    return stack;
}

function removeToast(toast) {
    if (!toast.isConnected) return;
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), FADE_MS);
}

function createToast(message, variant, duration) {
    const toast = document.createElement('div');
    const icon = ICONS[variant] ?? ICONS.primary;
    toast.className = 'cm-toast';
    toast.dataset.variant = variant;
    toast.setAttribute('role', variant === 'danger' ? 'alert' : 'status');
    toast.innerHTML = `
        <ltc-icon name="${esc(icon)}" aria-hidden="true"></ltc-icon>
        <span>${escapeHTML(String(message))}</span>
        <ltc-button variant="icon" aria-label="${esc(L`Dismiss`)}">
            <ltc-icon name="x-lg"></ltc-icon>
        </ltc-button>`;

    let timer = null;
    const dismiss = () => {
        clearTimeout(timer);
        removeToast(toast);
    };
    const schedule = () => {
        if (duration > 0) timer = setTimeout(dismiss, duration);
    };
    toast.querySelector('ltc-button[variant="icon"]').addEventListener('click', dismiss);
    toast.addEventListener('mouseenter', () => clearTimeout(timer));
    toast.addEventListener('mouseleave', schedule);
    schedule();
    return toast;
}

export const toastSystem = {
    show(message, { variant = 'primary', duration = DEFAULT_DURATION } = {}) {
        const toast = createToast(message, variant, duration);
        getStack().append(toast);
        requestAnimationFrame(() => toast.classList.add('is-visible'));
        return toast;
    },

    info(message, options = {}) {
        return this.show(message, { ...options, variant: 'primary' });
    },

    success(message, options = {}) {
        return this.show(message, { ...options, variant: 'success' });
    },

    warning(message, options = {}) {
        return this.show(message, { ...options, variant: 'warning' });
    },

    error(message, options = {}) {
        return this.show(message, { ...options, variant: 'danger' });
    },

    clear() {
        document.querySelector('.cm-toast-stack')?.replaceChildren();
    }
};

window.toast = toastSystem;
