import { esc } from '../../../../shared/htmlUtils.js';

export function flyoutOptionHtml({ value, label, preview }) {
    return (
        `<button type="button" data-option="${value}" aria-pressed="false"
                 aria-label="${esc(label)}">
            ${preview}
            <small>${value}</small>
        </button>`
    );
}

export function flyoutButtonHtml({ anchor, label, options }) {
    return (
        `<ltc-popup placement="right-start" distance="6" hover-bridge>
            ${anchor}
            <section class="flyout-options" role="group" aria-label="${esc(label)}">
                <strong>${esc(label)}</strong>
                <div>${options.map(flyoutOptionHtml).join('')}</div>
            </section>
        </ltc-popup>`
    );
}
