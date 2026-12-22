import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { quoteQueryValue } from '../../../domain/artLibrary/artQuery.js';

const L = localize('art-result-details');

function createText(tagName, text, className = '') {
    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;
}

function createButton(action, label, variant = '') {
    const button = document.createElement('sl-button');
    Object.assign(button, {
        size: 'small', textContent: label,
        variant: variant || 'default', outline: !variant
    });
    button.dataset.clickAction = action;
    return button;
}

function downloadHint() {
    return [
        L`Download opens the page the art was posted on.`,
        L`Save the image into one of your library folders and it appears in your library.`
    ].join(' ');
}

export default class ArtResultDetails extends ReactiveComponent {
    result = null;

    connectedCallback() {
        this.handleEvents('click', {
            download: () => this.openLink(this.result.url),
            artistProfile: () => this.openLink(this.result.artistUrl),
            moreLikeThis: () => this.query(`like:${this.result.id}`),
            moreByArtist: () => this.query(`a:${quoteQueryValue(this.result.artist)}`)
        });
        this.show(null);
    }

    query(query) {
        this.emit('cm-art-discover-query', { query });
    }

    async openLink(url) {
        try {
            await platform.openUrl(url);
        } catch (error) {
            toast.warning(L`Could not open the page: ${error.message}`);
        }
    }

    show(result, inLibrary = false) {
        this.result = result;
        if (!result) {
            const hint = L`Select a result to see where it comes from.`;
            this.replaceChildren(createText('p', hint, 'text-muted'));
            return;
        }
        this.replaceChildren(
            this.renderPreview(),
            this.renderFacts(inLibrary),
            this.renderActions(),
            createText('p', downloadHint(), 'text-muted')
        );
    }

    renderPreview() {
        const header = document.createElement('header');
        header.className = 'art-preview';
        const image = document.createElement('img');
        image.alt = '';
        image.src = this.result.imageUrl;
        header.append(image);
        return header;
    }

    renderFacts(inLibrary) {
        const { title, artist, platform: site } = this.result;
        const facts = document.createElement('section');
        facts.className = 'art-facts';
        facts.append(createText('strong', title || L`Untitled`));
        if (artist) facts.append(createText('span', artist));
        if (site) facts.append(createText('small', site, 'text-muted'));
        if (inLibrary) facts.append(createText('small', L`In your library`));
        return facts;
    }

    renderActions() {
        const { url, artistUrl, artist } = this.result;
        const footer = document.createElement('footer');
        if (url) footer.append(createButton('download', L`Download`, 'primary'));
        footer.append(createButton('moreLikeThis', L`More like this`));
        if (artist) footer.append(createButton('moreByArtist', L`More by this artist`));
        if (artistUrl) footer.append(createButton('artistProfile', L`Artist profile`));
        return footer;
    }
}

customElements.define('cm-art-result-details', ArtResultDetails);
