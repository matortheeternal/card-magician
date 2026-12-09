const L = localize('game-magic-statistics');
const SCRYFALL_API = 'https://api.scryfall.com';
const REQUEST_DELAY = 100;

function wait(milliseconds) {
    return new Promise(resolve => { setTimeout(resolve, milliseconds); });
}

async function fetchJson(url) {
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    const body = await response.json();
    if (response.ok) return body;
    throw new Error(body.details || L`Scryfall responded with status ${response.status}`);
}

export async function fetchScryfallSets() {
    const { data } = await fetchJson(`${SCRYFALL_API}/sets`);
    return data;
}

export async function searchScryfallCards(query) {
    const parameters = new URLSearchParams({ q: query, unique: 'cards', order: 'set' });
    const cards = [];
    let url = `${SCRYFALL_API}/cards/search?${parameters}`;
    while (url) {
        const page = await fetchJson(url);
        cards.push(...page.data);
        url = page.has_more ? page.next_page : null;
        if (url) await wait(REQUEST_DELAY);
    }
    return cards;
}
