import { esc } from '../../../shared/htmlUtils.js';

const L = localize('find-credits-modal');

function renderIconButton(name, label, action, ruleId) {
    return `<ltc-button variant="icon" aria-label="${esc(label)}"
        data-click-action="${action}" data-rule-id="${esc(ruleId)}">
        <ltc-icon name="${name}"></ltc-icon>
    </ltc-button>`;
}

function renderRule({ rule }) {
    const remove = rule.isPattern
        ? renderIconButton('x-lg', L`Remove pattern`, 'removePattern', rule.id)
        : '';
    const example = rule.example
        ? `<small class="text-muted">${esc(rule.example)}</small>`
        : '';
    return `<li>
        <div>
            <form-field field-id="${esc(rule.id)}"></form-field>
            ${example}
        </div>
        ${renderIconButton('arrow-up', L`Move up`, 'moveUp', rule.id)}
        ${renderIconButton('arrow-down', L`Move down`, 'moveDown', rule.id)}
        ${remove}
    </li>`;
}

export function renderRuleList(ruleSet) {
    return ruleSet.entries.map(renderRule).join('');
}

export function ruleFields(ruleSet) {
    return ruleSet.entries.map(({ rule }) => ({
        id: rule.id, type: 'switch', size: 'small', label: rule.name
    }));
}

export function patternHelp() {
    return [
        L`Matches file names without their extension.`,
        L`Use {title}, {artist}, and {platform} for credits, and {*} to skip text.`
    ].join(' ');
}
