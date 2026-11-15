const CODE_PARAMETER = 'code';

const form = document.querySelector('form');
const output = document.querySelector('output');
const button = form.querySelector('button');

function readCodeFromFragment() {
    const parameters = new URLSearchParams(location.hash.slice(1));
    const code = parameters.get(CODE_PARAMETER);
    if (!code) return;
    form.elements.code.value = code;
    history.replaceState(null, '', location.pathname);
}

function guessDeviceName() {
    const platform = navigator.userAgentData?.platform || navigator.platform || '';
    return platform ? `Browser on ${platform}` : 'Browser';
}

async function pair(event) {
    event.preventDefault();
    button.disabled = true;
    output.textContent = '';
    try {
        const response = await fetch('/api/pair', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                code: form.elements.code.value,
                name: form.elements.name.value || guessDeviceName()
            })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? 'Pairing failed.');
        location.replace('/');
    } catch (error) {
        output.textContent = error.message;
        button.disabled = false;
    }
}

readCodeFromFragment();
form.addEventListener('submit', pair);
