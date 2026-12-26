import openInspectionSettings from '../../settings/openInspectionSettings.js';
import '../cardForm/InspectionPopup.js';
import ProblemsTree from './ProblemsTree.js';
import ProblemsTreeViewport from './ProblemsTreeViewport.js';
import ReactiveComponent from '../ReactiveComponent.js';
import { onActiveProjectChanged } from '../../../domain/projects/projectManager.js';
import { executeAction } from '../../systems/actionSystem.js';
import { flushPendingCardSaves } from '../../systems/cardEditingSystem.js';
import { describeFindings } from '../cardForm/cardInspectionPresentation.js';

const L = localize('card-list');
const report = createReporter({ unit: 'ProjectInspections' });
const CHUNK_TIME = 8;
const PUBLISH_INTERVAL = 100;
function yieldToUI() {
    if (globalThis.scheduler?.postTask)
        return globalThis.scheduler.postTask(() => undefined, { priority: 'background' });
    return new Promise(resolve => { setTimeout(resolve, 0); });
}

function listedFinding(finding) {
    const {
        inspectionId, title, message, side, subcard, location, key, resolution, ignored
    } = finding;
    const field = location?.field;
    return {
        inspectionId, title, message, side, subcard, key, field, resolution, ignored
    };
}

export default class ProjectInspections extends ReactiveComponent {
    #project;
    #scannedCards;
    #resultsBranch;
    #ignoredBranch;
    #unsubscribe;
    #viewport;
    #showIgnored = false;
    #scanMembers;
    #scanId = 0;
    #onCardInspections = event => this.updateCard(event.detail);

    connectedCallback() {
        this.render();
        this.#viewport = new ProblemsTreeViewport(
            this.resultsRegion, this.resultsTree,
            (node, anchor) => this.activate(node, anchor)
        );
        this.handleEvents('click', {
            scanProblems: () => this.scan(),
            toggleIgnored: () => this.toggleIgnored(),
            expandProblems: () => this.setExpanded(true),
            collapseProblems: () => this.setExpanded(false)
        });
        this.on('inspection-resolve', event =>
            this.applyFinding(event.detail, 'resolve'));
        this.on('inspection-toggle-ignore', event =>
            this.applyFinding(event.detail, 'ignore'));
        this.#unsubscribe = onActiveProjectChanged(project => this.setProject(project));
        document.addEventListener('card-inspections-updated', this.#onCardInspections);
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.#scanId++;
        this.#unsubscribe?.();
        this.#viewport.disconnect();
        document.removeEventListener('card-inspections-updated', this.#onCardInspections);
    }

    get scanButton() {
        return this.querySelector('[data-click-action="scanProblems"]');
    }

    get status() {
        return this.querySelector('output');
    }

    get resultsRegion() {
        return this.querySelector('.problem-results');
    }

    get resultsTree() {
        return this.resultsRegion.querySelector('[role="tree"]');
    }

    get inspectionPopup() {
        return this.querySelector('cm-inspection-popup');
    }

    get ignoredButton() {
        return this.querySelector('[data-click-action="toggleIgnored"]');
    }

    toggleIgnored() {
        const show = !this.#showIgnored;
        this.setIgnoredVisible(show);
        if (show && !this.#scannedCards && !this.scanButton.disabled) void this.scan();
    }

    setIgnoredVisible(show) {
        this.inspectionPopup.close();
        const button = this.ignoredButton;
        button.querySelector('ltc-icon').name = show ? 'eye-slash' : 'eye';
        const label = show ? L`Hide ignored findings` : L`Show ignored findings`;
        button.setAttribute('aria-label', label);
        button.closest('ltc-tooltip').content = label;
        button.setAttribute('aria-pressed', String(show));
        this.#showIgnored = show;
        this.publish();
    }

    setExpanded(expanded) {
        this.inspectionPopup.close();
        this.#viewport.setExpanded(expanded);
    }

    get roots() {
        return this.#showIgnored
            ? [this.#resultsBranch.root, this.#ignoredBranch.root]
            : [this.#resultsBranch.root];
    }

    resetResults() {
        const definitions = window.activeGame?.inspections ?? [];
        const inspections = new Map(definitions.map(item => [item.id, item]));
        this.#resultsBranch = new ProblemsTree(L`Inspection Results`, inspections);
        this.#ignoredBranch = new ProblemsTree(L`Ignored`, inspections);
        this.#viewport.reset(this.roots);
    }

    publish() {
        this.#viewport.refresh(this.roots);
        this.inspectionPopup.position();
    }

    activate(node, anchor) {
        if (node.kind === 'card') return this.openCard(node.value);
        if (node.kind === 'type') return openInspectionSettings(node.value);
        if (node.kind === 'finding')
            return this.openFinding(anchor, { ...node.value, card: node.parent.value });
    }

    render() {
        this.innerHTML = `<header>
            <strong>${L`Problems`}</strong>
            <output aria-live="polite"></output>
            <ltc-tooltip content="${L`Scan`}">
                <ltc-button variant="icon" aria-label="${L`Scan`}"
                    data-click-action="scanProblems">
                    <ltc-icon name="arrow-clockwise"></ltc-icon>
                </ltc-button>
            </ltc-tooltip>
            <ltc-tooltip content="${L`Show ignored findings`}">
                <ltc-button variant="icon" aria-label="${L`Show ignored findings`}"
                    data-click-action="toggleIgnored"
                    aria-pressed="false">
                    <ltc-icon name="eye"></ltc-icon>
                </ltc-button>
            </ltc-tooltip>
            <ltc-tooltip content="${L`Expand all`}">
                <ltc-button variant="icon" aria-label="${L`Expand all`}"
                    data-click-action="expandProblems">
                    <ltc-icon name="chevron-expand"></ltc-icon>
                </ltc-button>
            </ltc-tooltip>
            <ltc-tooltip content="${L`Collapse all`}">
                <ltc-button variant="icon" aria-label="${L`Collapse all`}"
                    data-click-action="collapseProblems">
                    <ltc-icon name="chevron-contract"></ltc-icon>
                </ltc-button>
            </ltc-tooltip>
            <ltc-tooltip content="${L`Close Problems`}">
                <ltc-button variant="icon" aria-label="${L`Close Problems`}"
                    data-click-action="toggleProblems">
                    <ltc-icon name="x-lg"></ltc-icon>
                </ltc-button>
            </ltc-tooltip>
        </header>
        <div class="problem-results">
            <div role="tree" tabindex="0" aria-label="${L`Problems`}"></div>
        </div>
        <cm-inspection-popup></cm-inspection-popup>`;
    }

    setProject(project) {
        this.inspectionPopup.close();
        this.#scanId++;
        this.#project = project;
        this.#scannedCards = null;
        this.#scanMembers = null;
        this.resetResults();
        this.scanButton.disabled = false;
        this.setIgnoredVisible(false);
        this.status.textContent = '';
        const removeDeleted = () => this.removeDeletedCards();
        this.watch('cards', project, 'cards', removeDeleted);
        this.watch('inspection-overrides', project, 'inspectionOverrides', () => {
            if (this.#scannedCards || this.scanButton.disabled) void this.scan();
        });
    }

    removeDeletedCards() {
        if (!this.#scannedCards) return;
        const cards = new Set(this.#project.cards);
        if (this.#scanMembers) this.#scanMembers = cards;
        const removed = [...this.#scannedCards.keys()].filter(card => !cards.has(card));
        if (!removed.length) return;
        for (const card of removed) {
            this.#scannedCards.delete(card);
            this.showCard(card, []);
        }
        this.publish();
    }

    async scan() {
        const id = ++this.#scanId;
        this.scanButton.disabled = true;
        this.status.textContent = L`Scanning…`;
        try {
            await flushPendingCardSaves();
            if (id !== this.#scanId) return;
            this.inspectionPopup.close();
            this.#scannedCards = new Set();
            this.#scanMembers = new Set(this.#project.cards);
            this.resetResults();
            await this.collect(id);
            if (id !== this.#scanId) return;
            this.status.textContent = '';
        } catch (error) {
            report('scan', error);
            const message = L`Could not scan project.`;
            if (id === this.#scanId) this.status.textContent = message;
        } finally {
            if (id === this.#scanId) {
                this.#scanMembers = null;
                this.scanButton.disabled = false;
            }
        }
    }

    async collect(id) {
        const project = this.#project;
        const game = window.activeGame;
        const scanned = game.cardInspector.inspectProject(project);
        let deadline = performance.now() + CHUNK_TIME;
        let nextPublish = 0;
        for (const [card, items] of scanned) {
            this.collectCard(card, items, game.inspections);
            if (performance.now() < deadline) continue;
            if (performance.now() >= nextPublish) {
                this.publish();
                nextPublish = performance.now() + PUBLISH_INTERVAL;
            }
            await yieldToUI();
            if (id !== this.#scanId) return;
            deadline = performance.now() + CHUNK_TIME;
        }
        this.publish();
    }

    collectCard(card, items, inspections) {
        if (!this.#scanMembers.has(card)) return;
        this.#scannedCards.add(card);
        if (!items.length) return;
        const findings = describeFindings(items, inspections).map(listedFinding);
        this.showCard(card, findings);
    }

    updateCard({ project, card, findings }) {
        if (project !== this.#project || !this.#scannedCards?.has(card)) return;
        const listed = findings.map(listedFinding);
        this.showCard(card, listed);
        this.publish();
    }

    async openCard(card) {
        try {
            await executeAction('reveal-card', card);
        } catch (error) {
            report('openCard', error, [card]);
        }
    }

    openFinding(anchor, finding) {
        const scrollRegion = this.resultsRegion;
        this.inspectionPopup.open(anchor, [finding], { scrollRegion });
    }

    async applyFinding(finding, action) {
        this.inspectionPopup.close();
        try {
            await executeAction('reveal-card', finding.card);
            executeAction('apply-project-inspection', finding, action);
        } catch (error) {
            report('applyFinding', error, [finding.card]);
        }
    }

    showCard(card, findings) {
        this.#resultsBranch.setCard(card, findings.filter(item => !item.ignored));
        this.#ignoredBranch.setCard(card, findings.filter(item => item.ignored));
    }
}

customElements.define('cm-project-inspections', ProjectInspections);
