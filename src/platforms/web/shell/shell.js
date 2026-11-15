const ENVIRONMENT_URL = '/api/environment';
const UNAUTHORIZED = 401;

function freezeEnvironment(environment) {
    return Object.freeze({
        ...environment,
        args: Object.freeze([...environment.args]),
        paths: Object.freeze({ ...environment.paths })
    });
}

async function fetchEnvironment() {
    const response = await fetch(ENVIRONMENT_URL, {
        credentials: 'same-origin',
        headers: { Accept: 'application/json' }
    });
    if (response.status === UNAUTHORIZED) return { state: 'unpaired' };
    if (!response.ok) return { state: 'offline' };
    return { state: 'ready', environment: await response.json() };
}

function showMessage(state) {
    const message = document.querySelector(`[data-shell-state="${state}"]`);
    if (message) message.hidden = false;
}

function loadApplication(environment) {
    Object.defineProperty(window, 'appEnvironment', {
        value: freezeEnvironment(environment), enumerable: true
    });
    const script = document.createElement('script');
    script.type = 'module';
    script.src = '/js/main.js';
    script.dataset.shoelace = '/shoelace';
    document.body.append(script);
}

function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/serviceWorker.js').catch(error => {
        console.warn('Service worker registration failed:', error);
    });
}

async function start() {
    registerServiceWorker();
    const result = await fetchEnvironment().catch(() => ({ state: 'offline' }));
    if (result.state !== 'ready') return showMessage(result.state);
    loadApplication(result.environment);
}

void start();
