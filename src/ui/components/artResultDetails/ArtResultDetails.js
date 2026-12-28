import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { quoteQueryValue } from '../../../domain/artLibrary/artQuery.js';
import { renderTraits } from './artTraitList.js';

const L = localize('art-result-details');

function createText(tagName, text, className = '') {
    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;
}

function createButton(action, label, variant = '') {
    const button = document.createElement('ltc-button');
    Object.assign(button, {
        size: 'small', textContent: label,
        color: variant || 'default',
        variant: variant ? 'solid' : 'outline'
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

function canonMessage({ cardName, setName }) {
    if (!cardName)
        return L`This image carries the Magic logo, so it is likely official art.`;
    return L`This art is printed on ${cardName} (${setName}).`;
}

function createCanonWarning(canon) {
    const alert = document.createElement('ltc-alert');
    Object.assign(alert, { color: 'warning', open: true });
    const icon = document.createElement('ltc-icon');
    icon.name = 'exclamation-triangle';
    icon.dataset.slot = 'icon';
    alert.append(icon, canonMessage(canon));
    return alert;
}

export default class ArtResultDetails extends ReactiveComponent {
    result = null;

    get traits() { return this.querySelector('dl'); }

    connectedCallback() {
        this.handleEvents('click', {
            preview: () => this.emit('cm-art-preview', { asset: this.result }),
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
            ...result.canon ? [createCanonWarning(result.canon)] : [],
            this.renderActions(),
            createText('p', downloadHint(), 'text-muted'),
            document.createElement('dl')
        );
    }

    showTraits(groups) {
        this.traits.innerHTML = renderTraits(groups);
    }

    renderPreview() {
        const header = document.createElement('header');
        header.className = 'art-preview';
        const image = document.createElement('img');
        image.alt = '';
        image.src = this.result.imageUrl;
        image.dataset.clickAction = 'preview';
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
