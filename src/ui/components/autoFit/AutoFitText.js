import AutoFit from './AutoFit.js';

function hasText(node) {
    return node.textContent.trim().length > 0;
}

function isInlineVisualLeaf(node) {
    if (node.nodeType !== Node.ELEMENT_NODE || node.childNodes.length > 0)
        return false;
    const { display, position } = getComputedStyle(node);
    if (position === 'absolute' || position === 'fixed') return false;
    return display === 'inline' || display === 'inline-block'
        || display === 'inline-flex' || display === 'inline-grid';
}

function getTextRects(node, rects) {
    if (node.nodeType === Node.TEXT_NODE && hasText(node)) {
        const range = new Range();
        range.setStart(node, 0);
        range.setEnd(node, node.textContent.length);
        rects.push(...range.getClientRects());
        return rects;
    }
    if (isInlineVisualLeaf(node)) {
        const leafRects = [...node.getClientRects()]
            .filter(r => r.width > 0 && r.height > 0);
        rects.push(...leafRects);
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

function isInFlow(el) {
    const { position, display } = getComputedStyle(el);
    return display !== 'none' && position !== 'absolute' && position !== 'fixed';
}

const CONTENT_FIT_EPSILON = 0.5;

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

    getContentBounds() {
        const rect = this.getBoundingClientRect();
        const style = getComputedStyle(this);
        const scale = this.offsetHeight ? rect.height / this.offsetHeight : 1;
        const insetTop = (
            parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop)
        ) * scale;
        const insetBottom = (
            parseFloat(style.borderBottomWidth) + parseFloat(style.paddingBottom)
        ) * scale;
        return {
            top: rect.top + insetTop,
            bottom: rect.bottom - insetBottom
        };
    }

    fitsContentHeight() {
        const { top, bottom } = this.contentBounds;
        for (const child of this.children) {
            if (!isInFlow(child)) continue;
            const rect = child.getBoundingClientRect();
            if (rect.height === 0) continue;
            if (rect.top < top - CONTENT_FIT_EPSILON
                || rect.bottom > bottom + CONTENT_FIT_EPSILON)
                return false;
        }
        return true;
    }

    fit() {
        this.forbiddenRects = this.avoidedRects;
        this.contentBounds = this.getContentBounds();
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
        const fitsHeight = this.scrollHeight <= this.clientHeight
            && this.fitsContentHeight();
        return fitsWidth && fitsHeight && !this.textIntersects();
    }
}

customElements.define('auto-fit-text', AutoFitText);
