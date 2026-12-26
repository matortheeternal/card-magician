const DRAG_ACTIVATION_PX = 12;
const HORIZONTAL_RATIO = 1.5;
const MAX_CLOSE_THRESHOLD_PX = 100;
const CLOSE_THRESHOLD_RATIO = 0.28;

function isIgnoredTarget(target) {
    return Boolean(target?.closest?.('ltc-range, input[type="range"]'));
}

function isClosingDrag(dx, direction) {
    return direction === 'right' ? dx > 0 : dx < 0;
}

function isVerticalScroll(dx, dy) {
    return Math.abs(dy) > DRAG_ACTIVATION_PX && Math.abs(dy) >= Math.abs(dx);
}

function shouldStartDrag(dx, dy, direction) {
    return Math.abs(dx) >= DRAG_ACTIVATION_PX
        && Math.abs(dx) >= Math.abs(dy) * HORIZONTAL_RATIO
        && isClosingDrag(dx, direction);
}

export function bindDrawerSwipe(element, { direction, onClose }) {
    let startX = 0;
    let startY = 0;
    let lastDx = 0;
    let tracking = false;
    let dragging = false;

    const resetTransform = () => {
        element.style.transition = '';
        element.style.transform = '';
    };

    const tryStartDrag = (dx, dy) => {
        if (isVerticalScroll(dx, dy)) {
            tracking = false;
            return false;
        }
        if (!shouldStartDrag(dx, dy, direction)) return false;
        dragging = true;
        element.style.transition = 'none';
        return true;
    };

    const onTouchStart = event => {
        if (event.touches.length !== 1) return;
        if (!document.body.classList.contains('layout-mobile')) return;
        if (!element.classList.contains('open')) return;
        if (isIgnoredTarget(event.target)) return;
        const touch = event.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;
        lastDx = 0;
        tracking = true;
        dragging = false;
    };

    const onTouchMove = event => {
        if (!tracking || event.touches.length !== 1) return;
        const touch = event.touches[0];
        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;
        if (!dragging && !tryStartDrag(dx, dy)) return;
        lastDx = isClosingDrag(dx, direction) ? dx : 0;
        element.style.transform = `translateX(${lastDx}px)`;
    };

    const onTouchEnd = () => {
        if (!tracking) return;
        tracking = false;
        if (!dragging) return;
        dragging = false;
        const threshold = Math.min(
            MAX_CLOSE_THRESHOLD_PX, element.offsetWidth * CLOSE_THRESHOLD_RATIO
        );
        resetTransform();
        if (Math.abs(lastDx) >= threshold) onClose();
    };

    element.addEventListener('touchstart', onTouchStart, { passive: true });
    element.addEventListener('touchmove', onTouchMove, { passive: true });
    element.addEventListener('touchend', onTouchEnd, { passive: true });
    element.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
        element.removeEventListener('touchstart', onTouchStart);
        element.removeEventListener('touchmove', onTouchMove);
        element.removeEventListener('touchend', onTouchEnd);
        element.removeEventListener('touchcancel', onTouchEnd);
        resetTransform();
    };
}
