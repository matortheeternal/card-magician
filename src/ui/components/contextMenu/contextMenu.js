import ReactiveComponent from '../ReactiveComponent.js';
import MenuRenderer from '../../menus/MenuRenderer.js';

function pointAnchor(x, y) {
    return { getBoundingClientRect: () => new DOMRect(x, y, 0, 0) };
}

export default class ContextMenu extends ReactiveComponent {
    #renderer = new MenuRenderer();

    constructor() {
        super();
        this.onDocumentPointerDown = this.onDocumentPointerDown.bind(this);
    }

    connectedCallback() {
        this.render();
        this.bind();
    }

    disconnectedCallback() {
        this.close();
        super.disconnectedCallback();
    }

    get popup() {
        return this.querySelector('ltc-popup');
    }

    get popupBody() {
        return this.popup.querySelector(':scope > [popover] > [data-slot="body"]')
            ?? this.popup;
    }

    get firstMenuItem() {
        return this.popup.querySelector('ltc-menu-item');
    }

    bind() {
        this.on('ltc-select', event => this.onSelect(event));
        this.on('keydown', event => this.onKeyDown(event));
        this.on('contextmenu', event => event.preventDefault());
    }

    async open(menu, x, y) {
        this.close();
        this.popupBody.replaceChildren(this.#renderer.render(menu));
        this.popup.anchor = pointAnchor(x, y);
        this.popup.active = true;
        document.addEventListener('pointerdown', this.onDocumentPointerDown, true);
        await Promise.resolve();
        this.firstMenuItem?.focus();
    }

    close() {
        document.removeEventListener('pointerdown', this.onDocumentPointerDown, true);
        if (!this.popup?.active) return;
        this.popup.active = false;
        this.popupBody.replaceChildren();
    }

    onSelect(event) {
        if (event.detail.item.hasAttribute('data-has-submenu')) return;
        this.close();
    }

    onKeyDown(event) {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        this.close();
    }

    onDocumentPointerDown(event) {
        if (this.contains(event.target)) return;
        this.close();
    }

    render() {
        this.innerHTML = (
            `<ltc-popup placement="bottom-start" flip shift
                shift-padding="8"></ltc-popup>`
        );
    }
}

customElements.define('cm-context-menu', ContextMenu);
