const cache = new Map();

function readBlob(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
}

async function fetchDataUrl(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
    return readBlob(await response.blob());
}

export default function loadDataUrl(url) {
    if (url.startsWith('data:')) return Promise.resolve(url);
    if (!cache.has(url)) cache.set(url, fetchDataUrl(url));
    return cache.get(url);
}
