import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import KnownArtists from '../../../domain/artLibrary/credits/KnownArtists.js';
import {
    hasCredits, proposeCredits
} from '../../../domain/artLibrary/credits/findCredits.js';
import {
    displayName, displayText
} from '../../../domain/artLibrary/credits/creditText.js';
import {
    saveCreditRules
} from '../../../domain/artLibrary/credits/creditRulePreferences.js';
import { findImageMatches } from '../../../domain/artLibrary/credits/imageMatches.js';
import { getArtSource } from '../../../domain/artSources/artSources.js';
import { imageCountLabel } from '../../components/artBrowser/imageCountLabel.js';
import { createPreviewRow } from './creditPreview.js';
import { patternHelp, renderRuleList, ruleFields } from './creditRuleList.js';
import WordSelection from './WordSelection.js';

const L = localize('find-credits-modal');
const PHRASE_CLEANERS = { artist: displayName, title: displayText };

function replacesLabel(previous) {
    return L`Replaces ${previous}`;
}

export default class FindCreditsModal extends Modal {
    static id = 'cm-find-credits-modal';
    capturesHotkeys = true;
    #draft = { pattern: '', overwrite: false };
    #proposals = [];
    #excluded = new Set();
    #manual = new Map();
    #selection = new WordSelection();
    #assets = new Map();
    #imageMatches = null;
    #matching = false;

    get model() { return this.#draft; }
    get ruleSet() { return this.data.rules; }
    get ruleList() { return this.querySelector('.credit-rules'); }
    get previewBody() { return this.querySelector('.credit-preview tbody'); }
    get summary() { return this.querySelector('.credit-summary'); }
    get assignBar() { return this.querySelector('.credit-assign'); }
    get assignHint() { return this.querySelector('.credit-assign-hint'); }
    get applyButton() { return this.querySelector('[data-click-action="apply"]'); }

    get fields() {
        return [
            ...ruleFields(this.ruleSet),
            { id: 'pattern', label: L`Add a file name pattern`,
                placeholder: '{artist} - {title}', description: patternHelp() },
            { id: 'overwrite', type: 'switch', label: L`Replace existing credits` }
        ];
    }

    get chosen() {
        return this.#proposals.filter(proposal => {
            return hasCredits(proposal) && !this.#excluded.has(proposal.asset.id);
        });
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
            selectWord: event => this.selectWord(event),
            assignArtist: () => this.assignPhrase('artist'),
            assignTitle: () => this.assignPhrase('title'),
            apply: () => this.apply()
        };
    }

    connectedCallback() {
        this.title = L`Find credits`;
        this.#assets = new Map(this.data.assets.map(asset => [asset.id, asset]));
        this.syncRuleSwitches();
        super.connectedCallback();
        this.setAttribute('role', 'dialog');
        this.setAttribute('aria-modal', 'true');
        this.setAttribute('aria-label', this.title);
        this.renderRules();
        this.updatePreview();
        void this.loadImageMatches();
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
            void this.loadImageMatches();
        }
        this.updatePreview();
    }

    get needsImageMatches() {
        if (this.#imageMatches) return false;
        return this.ruleSet.enabledRules.some(rule => rule.usesImageMatches);
    }

    async loadImageMatches() {
        if (!this.needsImageMatches || this.#matching) return;
        this.#matching = true;
        this.updateSummary();
        try {
            const source = await getArtSource();
            this.#imageMatches = await findImageMatches(source, this.data.assets);
        } catch (error) {
            this.#imageMatches = new Map();
            toast.warning(L`aether-index could not be searched: ${error.message}`);
        }
        this.#matching = false;
        if (this.isConnected) this.updatePreview();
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
        this.saveRules();
    }

    saveRules() {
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
        this.saveRules();
    }

    wordAt(element) {
        const { assetId, wordIndex } = element.dataset;
        return [this.#assets.get(assetId), Number(wordIndex)];
    }

    selectWord(event) {
        this.#selection.select(...this.wordAt(event.target), event.shiftKey);
        for (const button of this.querySelectorAll('.credit-word')) {
            const selected = this.#selection.includes(...this.wordAt(button));
            button.setAttribute('aria-pressed', String(selected));
        }
        this.updateAssignBar();
    }

    assignPhrase(field) {
        const { asset, phrase } = this.#selection;
        const value = PHRASE_CLEANERS[field](phrase);
        this.#manual.set(asset.id, { ...this.#manual.get(asset.id), [field]: value });
        this.#excluded.delete(asset.id);
        this.#selection.clear();
        if (field === 'artist') this.ruleSet.addArtist(value);
        this.saveRules();
    }

    updateAssignBar() {
        const empty = this.#selection.isEmpty;
        this.assignBar.hidden = empty;
        this.assignHint.hidden = !empty;
        if (empty) return;
        this.assignBar.querySelector('strong').textContent = this.#selection.phrase;
    }

    renderRules() {
        this.ruleList.innerHTML = renderRuleList(this.ruleSet);
    }

    get knownArtists() {
        const names = artLibrary.assets.map(asset => asset.artist);
        return new KnownArtists([...this.ruleSet.artists, ...names]);
    }

    updatePreview() {
        const context = {
            knownArtists: this.knownArtists,
            overwrite: this.#draft.overwrite,
            manual: this.#manual,
            imageMatches: this.#imageMatches
        };
        const rules = this.ruleSet.enabledRules;
        this.#proposals = proposeCredits(this.data.assets, rules, context);
        const options = {
            excluded: this.#excluded, selection: this.#selection, replacesLabel
        };
        this.previewBody.replaceChildren(...this.#proposals.map(proposal => {
            return createPreviewRow(proposal, options);
        }));
        this.updateAssignBar();
        this.updateSummary();
    }

    updateSummary() {
        const found = this.#proposals.filter(hasCredits).length;
        const total = this.data.assets.length;
        const lines = [found
            ? L`Found credits for ${found} of ${imageCountLabel(total)}.`
            : L`No new credits found.`];
        if (this.#matching) lines.push(L`Looking for these images on aether-index…`);
        this.summary.textContent = lines.join(' ');
        const count = this.chosen.length;
        this.applyButton.disabled = !count;
        const body = this.applyButton
            .querySelector(':scope > button > [data-slot="body"]')
            ?? this.applyButton;
        body.textContent = L`Apply to ${imageCountLabel(count)}`;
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
                    <ltc-button size="small" variant="outline" color="success"
                        data-click-action="addPattern">${L`Add`}</ltc-button>
                </div>
                <form-field field-id="overwrite"></form-field>
            </aside>
            <section class="credit-results">
                <p class="credit-summary"></p>
                ${this.renderAssignBar()}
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

    renderAssignBar() {
        const hint = [
            L`Click words in a file name to use them as its artist or title.`,
            L`Shift-click another word to select a phrase.`
        ].join(' ');
        return `
            <p class="credit-assign-hint text-muted">${hint}</p>
            <div class="credit-assign" hidden>
                <strong></strong>
                <ltc-button size="small" variant="outline"
                    data-click-action="assignArtist">
                    ${L`Use as artist`}
                </ltc-button>
                <ltc-button size="small" variant="outline"
                    data-click-action="assignTitle">
                    ${L`Use as title`}
                </ltc-button>
            </div>`;
    }

    renderActions() {
        return `
            <ltc-button data-click-action="close">${L`Cancel`}</ltc-button>
            <ltc-button data-click-action="apply" color="primary"></ltc-button>`;
    }
}

registerModal(FindCreditsModal);
