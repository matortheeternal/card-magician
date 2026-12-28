import { BRUSH_SIZES } from './brushSizes.js';
import { esc } from '../../../../shared/htmlUtils.js';

const L = localize('popout-editor');
const LARGEST_DOT = 32;
const SMALLEST_DOT = 4;

function dotSize(size) {
    const largest = BRUSH_SIZES[BRUSH_SIZES.length - 1];
    return SMALLEST_DOT + (LARGEST_DOT - SMALLEST_DOT) * Math.sqrt(size / largest);
}

function sizeButton(size) {
    return (
        `<button type="button" data-size="${size}" aria-pressed="false"
                 aria-label="${esc(L`${size} pixels`)}">
            <span style="--dot-size: ${dotSize(size).toFixed(1)}px"></span>
            <small>${size}</small>
        </button>`
    );
}

export default function brushToolButtonHtml({ tool, icon, label }) {
    return (
        `<ltc-popup placement="right-start" distance="6" hover-bridge>
            <ltc-button data-slot="anchor" variant="icon" data-tool="${esc(tool)}"
                        aria-label="${esc(label)}">
                <ltc-icon name="${esc(icon)}"></ltc-icon>
            </ltc-button>
            <section class="brush-sizes" role="group" aria-label="${esc(label)}">
                <strong>${esc(label)}</strong>
                <div>${BRUSH_SIZES.map(sizeButton).join('')}</div>
            </section>
        </ltc-popup>`
    );
}
