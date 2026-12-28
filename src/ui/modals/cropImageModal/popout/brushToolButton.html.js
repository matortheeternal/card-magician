import { BRUSH_SIZES } from './brushSizes.js';
import { flyoutButtonHtml } from './flyoutButton.html.js';
import { esc } from '../../../../shared/htmlUtils.js';

const L = localize('popout-editor');
const LARGEST_DOT = 32;
const SMALLEST_DOT = 4;

function dotSize(size) {
    const largest = BRUSH_SIZES[BRUSH_SIZES.length - 1];
    return SMALLEST_DOT + (LARGEST_DOT - SMALLEST_DOT) * Math.sqrt(size / largest);
}

function sizeOption(size) {
    return {
        value: size,
        label: L`${size} pixels`,
        preview: `<span style="--dot-size: ${dotSize(size).toFixed(1)}px"></span>`
    };
}

export default function brushToolButtonHtml({ tool, icon, label }) {
    return flyoutButtonHtml({
        anchor: (
            `<ltc-button data-slot="anchor" variant="icon" data-tool="${esc(tool)}"
                         aria-label="${esc(label)}">
                <ltc-icon name="${esc(icon)}"></ltc-icon>
            </ltc-button>`
        ),
        label,
        options: BRUSH_SIZES.map(sizeOption)
    });
}
