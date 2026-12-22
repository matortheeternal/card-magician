import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import { esc } from '../../../shared/htmlUtils.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import KnownArtists from '../../../domain/artLibrary/credits/KnownArtists.js';
import { findCredits } from '../../../domain/artLibrary/credits/findCredits.js';
import {
    saveCreditRules
} from '../../../domain/artLibrary/credits/creditRulePreferences.js';
import { imageCountLabel } from '../../components/artBrowser/imageCountLabel.js';
import { createPreviewRow } from './creditPreview.js';

const L = localize('find-credits-modal');

function renderIconButton(name, label, action, ruleId) {
    return `<sl-icon-button name="${name}" label="${esc(label)}"
        data-click-action="${action}" data-rule-id="${esc(ruleId)}"></sl-icon-button>`;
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

function patternHelp() {
    return [
        L`Matches file names without their extension.`,
        L`Use {title}, {artist}, and {platform} for credits, and {*} to skip text.`
    ].join(' ');
}

function replacesLabel(previous) {
    return L`Replaces ${previous}`;
}

export default class FindCreditsModal extends Modal {
    static id = 'cm-find-credits-modal';
    capturesHotkeys = true;
    #draft = { pattern: '', overwrite: false };
    #proposals = [];
    #excluded = new Set();

    get model() { return this.#draft; }
    get ruleSet() { return this.data.rules; }
    get ruleList() { return this.querySelector('.credit-rules'); }
    get previewBody() { return this.querySelector('.credit-preview tbody'); }
    get summary() { return this.querySelector('.credit-summary'); }
    get applyButton() { return this.querySelector('[data-click-action="apply"]'); }

    get fields() {
        const rules = this.ruleSet.entries.map(({ rule }) => ({
            id: rule.id, type: 'switch', size: 'small', label: rule.name
        }));
        return [
            ...rules,
            { id: 'pattern', label: L`Add a file name pattern`,
                placeholder: '{artist} - {title}', description: patternHelp() },
            { id: 'overwrite', type: 'switch', label: L`Replace existing credits` }
        ];
    }

    get chosen() {
        return this.#proposals.filter(({ asset }) => !this.#excluded.has(asset.id));
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            addPattern: () => this.addPattern(),
            removePattern: event => this.changeRules(event, id => {
                this.ruleSet.removePattern(id);
            }),
            moveUp: event => this.changeRules(event, id => this.ruleSet.move(id, -1)),
            moveDown: event => this.changeRules(event, id => this.ruleSet.move(id, 1)),
            apply: () => this.apply()
        };
    }

    connectedCallback() {
        this.title = L`Find credits`;
        this.syncRuleSwitches();
        super.connectedCallback();
        this.setAttribute('role', 'dialog');
        this.setAttribute('aria-modal', 'true');
        this.setAttribute('aria-label', this.title);
        this.renderRules();
        this.updatePreview();
    }

    bind() {
        super.bind();
        this.on('cm-field-changed', ({ detail }) => this.onFieldChanged(detail.fieldId));
        this.on('change', event => this.onCheckboxChange(event));
    }

    syncRuleSwitches() {
        for (const { rule, enabled } of this.ruleSet.entries)
            this.#draft[rule.id] = enabled;
    }

    onFieldChanged(fieldId) {
        if (fieldId === 'pattern') return;
        if (fieldId !== 'overwrite') {
            this.ruleSet.setEnabled(fieldId, this.#draft[fieldId]);
            void saveCreditRules(this.ruleSet);
        }
        this.updatePreview();
    }

    onCheckboxChange(event) {
        const { assetId } = event.target.dataset;
        if (!assetId) return;
        if (event.target.checked) this.#excluded.delete(assetId);
        if (!event.target.checked) this.#excluded.add(assetId);
        this.updateSummary();
    }

    changeRules(event, change) {
        change(event.target.closest('[data-rule-id]').dataset.ruleId);
        void saveCreditRules(this.ruleSet);
        this.syncRuleSwitches();
        this.renderRules();
        this.updatePreview();
    }

    addPattern() {
        if (!this.ruleSet.addPattern(this.#draft.pattern)) {
            toast.warning(L`A pattern needs {title}, {artist}, or {platform}.`);
            return;
        }
        this.#draft.pattern = '';
        this.querySelector('form-field[field-id="pattern"]').fieldElement.loadValue();
        void saveCreditRules(this.ruleSet);
        this.syncRuleSwitches();
        this.renderRules();
        this.updatePreview();
    }

    renderRules() {
        this.ruleList.innerHTML = this.ruleSet.entries.map(renderRule).join('');
    }

    updatePreview() {
        const context = {
            knownArtists: KnownArtists.fromAssets(artLibrary.assets),
            overwrite: this.#draft.overwrite
        };
        const rules = this.ruleSet.enabledRules;
        this.#proposals = findCredits(this.data.assets, rules, context);
        this.previewBody.replaceChildren(...this.#proposals.map(proposal => {
            return createPreviewRow(proposal, this.#excluded, replacesLabel);
        }));
        this.updateSummary();
    }

    updateSummary() {
        const found = this.#proposals.length;
        const total = this.data.assets.length;
        this.summary.textContent = found
            ? L`Found credits for ${found} of ${imageCountLabel(total)}.`
            : L`No new credits found in these file names.`;
        const count = this.chosen.length;
        this.applyButton.disabled = !count;
        this.applyButton.textContent = L`Apply to ${imageCountLabel(count)}`;
    }

    apply() {
        const proposals = this.chosen;
        this.close();
        artLibrary.applyCredits(proposals);
        toast.success(L`Credited ${imageCountLabel(proposals.length)}.`);
    }

    renderBody() {
        return `
            <aside class="credit-options">
                <strong>${L`Rules`}</strong>
                <small class="text-muted">${L`Earlier rules win.`}</small>
                <ol class="credit-rules"></ol>
                <div class="credit-pattern">
                    <form-field field-id="pattern"></form-field>
                    <sl-button size="small" variant="success" outline
                        data-click-action="addPattern">${L`Add`}</sl-button>
                </div>
                <form-field field-id="overwrite"></form-field>
            </aside>
            <section class="credit-results">
                <p class="credit-summary"></p>
                <div class="credit-preview">
                    <table>
                        <thead><tr>
                            <th></th><th>${L`File`}</th><th>${L`Title`}</th>
                            <th>${L`Artist`}</th><th>${L`Platform`}</th>
                            <th>${L`Source page`}</th><th>${L`Found by`}</th>
                        </tr></thead>
                        <tbody></tbody>
                    </table>
                </div>
            </section>`;
    }

    renderActions() {
        return `
            <sl-button data-click-action="close">${L`Cancel`}</sl-button>
            <sl-button data-click-action="apply" variant="primary"></sl-button>`;
    }
}

registerModal(FindCreditsModal);
