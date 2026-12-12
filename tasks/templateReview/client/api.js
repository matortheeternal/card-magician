async function requestJson(url, options) {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok)
        throw new Error(data.error ?? `Request failed (${response.status})`);
    return data;
}

function postAction(endpoint, id) {
    return requestJson(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
    });
}

export async function fetchItems() {
    const { items } = await requestJson('/api/items');
    return items;
}

export async function rescanItems() {
    const { items } = await requestJson('/api/rescan', { method: 'POST' });
    return items;
}

export async function approveItem(id) {
    const { item } = await postAction('/api/approve', id);
    return item;
}

export async function flagItem(id) {
    const { item } = await postAction('/api/flag', id);
    return item;
}

export async function resetItem(id) {
    const { item } = await postAction('/api/reset', id);
    return item;
}

export function imageUrl(id, variant, version) {
    const params = new URLSearchParams({ id, variant, v: String(version) });
    return `/api/image?${params.toString()}`;
}
