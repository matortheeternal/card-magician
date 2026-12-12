import { imageUrl } from './api.js';

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function applyZoom(image, zoom) {
    if (zoom !== '200' || !image.naturalWidth) return;
    image.style.width = `${image.naturalWidth * 2}px`;
    image.style.height = `${image.naturalHeight * 2}px`;
}

function buildImage(src, alt, zoom, onLoad) {
    const image = createElement('img', 'card-image');
    image.src = src;
    image.alt = alt;
    image.addEventListener('load', () => {
        applyZoom(image, zoom);
        onLoad?.(image);
    });
    return image;
}

function buildPanel(label, content) {
    const panel = createElement('div', 'card-panel');
    panel.append(createElement('div', 'card-panel-label', label));
    const frame = createElement('div', 'image-frame');
    frame.append(content);
    panel.append(frame);
    return panel;
}

function buildMissing(message) {
    return createElement('div', 'missing-box', message);
}

export default class ComparisonViewer {
    constructor(container, onDimensions) {
        this.container = container;
        this.onDimensions = onDimensions;
        this.swipeRatio = 0.5;
        this.blinkShowing = 'actual';
        this.version = 0;
        this.renderers = {
            'side-by-side': (item, zoom) => this.renderSideBySide(item, zoom),
            'swipe': (item, zoom) => this.renderSwipe(item, zoom),
            'blink': (item, zoom) => this.renderBlink(item, zoom),
            'diff': (item, zoom) => this.renderDiffOnly(item, zoom)
        };
    }

    render(item, { mode, zoom, backdrop }) {
        this.version++;
        this.dimensions = { expected: null, actual: null };
        this.container.className = `viewer backdrop-${backdrop}`;
        this.container.replaceChildren();
        const grid = createElement('div', `compare-grid zoom-${zoom}`);
        const renderer = this.renderers[mode] ?? this.renderers['side-by-side'];
        grid.append(...renderer(item, zoom));
        this.container.append(grid);
    }

    toggleBlink(item, viewOptions) {
        this.blinkShowing = this.blinkShowing === 'actual' ? 'expected' : 'actual';
        if (viewOptions.mode === 'blink') this.render(item, viewOptions);
    }

    recordDimension(key, image) {
        this.dimensions[key] = `${image.naturalWidth}×${image.naturalHeight}`;
        this.onDimensions(this.dimensions);
    }

    renderSideBySide(item, zoom) {
        const expectedContent = item.hasExpected
            ? buildImage(
                imageUrl(item.id, 'expected', this.version),
                'Expected',
                zoom,
                img => this.recordDimension('expected', img)
            )
            : buildMissing('No expected baseline yet');
        const actualContent = buildImage(
            imageUrl(item.id, 'actual', this.version),
            'Actual',
            zoom,
            img => this.recordDimension('actual', img)
        );
        const panels = [
            buildPanel('Expected (Old)', expectedContent),
            buildPanel('Actual (New)', actualContent)
        ];
        if (!item.hasDiff) return panels;
        const diffImage = buildImage(
            imageUrl(item.id, 'diff', this.version),
            'Diff',
            zoom
        );
        panels.push(buildPanel('Diff', diffImage));
        return panels;
    }

    renderSwipe(item, zoom) {
        if (!item.hasExpected) {
            return [buildPanel(
                'Actual (New)', buildMissing('No expected image to swipe')
            )];
        }
        const stage = createElement('div', 'swipe-container');
        const actualImg = buildImage(
            imageUrl(item.id, 'actual', this.version),
            'Actual',
            zoom,
            img => this.recordDimension('actual', img)
        );
        const overlay = createElement('div', 'swipe-overlay');
        const expectedImg = buildImage(
            imageUrl(item.id, 'expected', this.version),
            'Expected',
            zoom,
            img => this.recordDimension('expected', img)
        );
        overlay.append(expectedImg);
        const divider = createElement('div', 'swipe-divider');
        divider.append(createElement('div', 'swipe-handle', '↔'));
        stage.append(actualImg, overlay, divider);
        this.bindSwipe(stage, overlay, divider);
        this.positionSwipe(overlay, divider, this.swipeRatio);
        return [buildPanel('Swipe: Old (left) vs New (right)', stage)];
    }

    bindSwipe(stage, overlay, divider) {
        let dragging = false;
        const update = event => {
            const rect = stage.getBoundingClientRect();
            if (!rect.width) return;
            const ratio = (event.clientX - rect.left) / rect.width;
            this.swipeRatio = Math.max(0, Math.min(1, ratio));
            this.positionSwipe(overlay, divider, this.swipeRatio);
        };
        stage.addEventListener('pointerdown', event => {
            dragging = true;
            stage.setPointerCapture(event.pointerId);
            update(event);
        });
        stage.addEventListener('pointermove', event => {
            if (dragging) update(event);
        });
        stage.addEventListener('pointerup', () => { dragging = false; });
    }

    positionSwipe(overlay, divider, ratio) {
        const percent = `${(ratio * 100).toFixed(2)}%`;
        overlay.style.clipPath = `inset(0 ${100 - ratio * 100}% 0 0)`;
        divider.style.left = percent;
    }

    renderBlink(item, zoom) {
        if (!item.hasExpected) {
            return [buildPanel(
                'Actual (New)', buildMissing('No expected image to blink')
            )];
        }
        const showing = this.blinkShowing;
        const label = showing === 'actual'
            ? 'Showing: Actual (New) — click or press B / Space'
            : 'Showing: Expected (Old) — click or press B / Space';
        const image = buildImage(
            imageUrl(item.id, showing, this.version),
            showing,
            zoom,
            img => this.recordDimension(showing, img)
        );
        image.classList.add('blink-stage');
        image.addEventListener('click', () => {
            this.blinkShowing = showing === 'actual' ? 'expected' : 'actual';
            const mode = 'blink';
            const backdrop = this.container.className.replace('viewer backdrop-', '');
            this.render(item, { mode, zoom, backdrop });
        });
        return [buildPanel(label, image)];
    }

    renderDiffOnly(item, zoom) {
        if (!item.hasDiff)
            return [buildPanel('Diff', buildMissing('No pixel diff image available'))];
        const diffImage = buildImage(
            imageUrl(item.id, 'diff', this.version),
            'Diff',
            zoom
        );
        return [buildPanel('Diff', diffImage)];
    }
}
