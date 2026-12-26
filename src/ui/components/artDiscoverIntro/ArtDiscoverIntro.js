import ReactiveComponent from '../ReactiveComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('art-discover-intro');

function searchExamples() {
    return [
        { query: 'Glint-Eye Nephilim', hint: L`Art like a card` },
        { query: 'nephilim', hint: L`Art like every card of a type` },
        { query: 's:gpt', hint: L`Art in the style of a set` },
        { query: 'green elf in a forest', hint: L`Colors, types and a description` },
        { query: 'red dragon -c:b', hint: L`Exclude with a minus sign` },
        { query: 'tag:wings angel', hint: L`Tags describing the picture` }
    ];
}

function searchSyntax() {
    return [
        ['card:"Name"', L`Art resembling a card's art`],
        ['s:code', L`Art resembling a set's art`],
        ['t:type', L`A card type or subtype`],
        ['c:wubrg', L`Colors`],
        ['a:"Artist"', L`One artist's work`],
        ['tag:word', L`A tag`],
        ['"quoted text"', L`A literal description`],
        ['-term', L`Exclude a term`]
    ];
}

function renderExample({ query, hint }) {
    return `<li>
        <ltc-button pill data-click-action="example" data-query="${esc(query)}">
            ${escapeHTML(query)}
        </ltc-button>
        <small class="text-muted">${hint}</small>
    </li>`;
}

function renderSyntax([code, text]) {
    return `<dt><code>${escapeHTML(code)}</code></dt><dd>${text}</dd>`;
}

export default class ArtDiscoverIntro extends ReactiveComponent {
    connectedCallback() {
        this.render();
        this.handleEvents('click', {
            example: ({ target }) => {
                const { query } = target.closest('[data-query]').dataset;
                this.emit('cm-art-discover-query', { query });
            }
        });
    }

    render() {
        const description = [
            L`Search by description, card, type, or set.`,
            L`Drop an image anywhere here to find similar art.`,
            L`Use Stack to search within a previous search.`
        ].join(' ');
        this.innerHTML = `
            <h1>${L`Find art for your cards`}</h1>
            <p class="text-muted">${description}</p>
            <ul>${searchExamples().map(renderExample).join('')}</ul>
            <ltc-details summary="${esc(L`Search syntax`)}">
                <dl>${searchSyntax().map(renderSyntax).join('')}</dl>
            </ltc-details>`;
    }
}

customElements.define('cm-art-discover-intro', ArtDiscoverIntro);
