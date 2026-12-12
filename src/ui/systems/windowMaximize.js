import platform from '../../shared/platformAdapter.js';

const RESIZE_TIMEOUT_MS = 500;
const IDLE_TIMEOUT_MS = 500;

function nextIdle() {
    if (typeof requestIdleCallback !== 'function') {
        return new Promise(resolve => {
            setTimeout(resolve, 0);
        });
    }
    return new Promise(resolve => {
        requestIdleCallback(() => resolve(), { timeout: IDLE_TIMEOUT_MS });
    });
}

function nextResize() {
    return new Promise(resolve => {
        const controller = new AbortController();
        const done = () => {
            controller.abort();
            clearTimeout(timer);
            resolve();
        };
        const timer = setTimeout(done, RESIZE_TIMEOUT_MS);
        window.addEventListener('resize', done, { signal: controller.signal });
    });
}

function nextFrame() {
    return new Promise(resolve => {
        requestAnimationFrame(() => setTimeout(resolve));
    });
}

export async function maximizeAndRepaint() {
    await nextIdle();
    const resized = nextResize();
    await platform.maximizeWindow();
    await resized;
    await nextFrame();
}
