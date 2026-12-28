import { FEATHER_AMOUNTS } from './featherAmounts.js';
import { flyoutButtonHtml } from './flyoutButton.html.js';
import { esc } from '../../../../shared/htmlUtils.js';

const L = localize('popout-editor');

function featherOption(amount) {
    return {
        value: amount,
        label: L`${amount} pixels`,
        preview: `<span class="soft" style="--feather: ${amount}px"></span>`
    };
}

export default function featherButtonHtml() {
    const label = L`Feather edges (F)`;
    return flyoutButtonHtml({
        anchor: (
            `<ltc-button data-slot="anchor" variant="icon" data-action="feather"
                         aria-label="${esc(label)}">
                <ltc-icon name="feather"></ltc-icon>
            </ltc-button>`
        ),
        label,
        options: FEATHER_AMOUNTS.map(featherOption)
    });
}
