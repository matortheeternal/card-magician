import AutoFit from './AutoFit.js';

function hasText(node) {
    return node.textContent.trim().length > 0;
}

function getTextRects(node, rects) {
    if (node.nodeType === Node.TEXT_NODE && hasText(node)) {
        const range = new Range();
        range.setStart(node, 0);
        range.setEnd(node, node.textContent.length);
        rects.push(...range.getClientRects());
        return rects;
    }
    for (const child of node.childNodes)
        getTextRects(child, rects);
    return rects;
}

function rectsIntersect(rect1, rect2) {
    return !(rect1.right < rect2.left
          || rect1.left > rect2.right
          || rect1.bottom < rect2.top
          || rect1.top > rect2.bottom);
}

class AutoFitText extends AutoFit {
    static get observedAttributes() {
        return ['min', 'max', 'avoid'];
    }

    constructor() {
        super();
        this.avoidSelectors = [];
        this.avoidedElements = [];
        this.forbiddenRects = [];
    }

    connectedCallback() {
        super.connectedCallback();
        this.observeAvoidedElements();
    }

    attributeChangedCallback(name, _, value) {
        if (name === 'avoid') this.updateAvoidSelectors(value);
        super.attributeChangedCallback(name, _, value);
    }

    updateAvoidSelectors(value) {
        this.avoidSelectors = value.split(';')
            .map(s => s.trim())
            .filter(Boolean);
        this.observeAvoidedElements();
    }

    observeAvoidedElements() {
        for (const el of this.avoidedElements)
            this.resizeObserver.unobserve(el);
        const root = this.getRootNode();
        this.avoidedElements = this.avoidSelectors
            .flatMap(selector => [...root.querySelectorAll(selector)]);
        for (const el of this.avoidedElements)
            this.resizeObserver.observe(el);
    }

    get avoidedRects() {
        return this.avoidedElements.flatMap(el => [...el.getClientRects()]);
    }

    intersectsForbidden(textRect) {
        return this.forbiddenRects.some(rect => rectsIntersect(textRect, rect));
    }

    textIntersects() {
        if (!this.forbiddenRects.length) return false;

        const textRects = getTextRects(this, []);
        return textRects.some(textRect => this.intersectsForbidden(textRect));
    }

    fit() {
        this.forbiddenRects = this.avoidedRects;
        super.fit();
    }

    applyFit(size) {
        this.checkFit(size);
    }

    checkFit(size) {
        this.style.fontSize = `${size}px`;
        return this.fitsAligned(false) || this.fitsRaised();
    }

    fitsRaised() {
        if (!this.forbiddenRects.length) return false;
        return this.fitsAligned(true);
    }

    fitsAligned(raised) {
        this.toggleAttribute('raised', raised);
        const fitsWidth = this.scrollWidth <= this.clientWidth;
        const fitsHeight = this.scrollHeight <= this.clientHeight;
        return fitsWidth && fitsHeight && !this.textIntersects();
    }
}

customElements.define('auto-fit-text', AutoFitText);
