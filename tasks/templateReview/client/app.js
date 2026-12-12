import {
    approveItem, fetchItems, flagItem, rescanItems, resetItem
} from './api.js';
import { renderEmptyState, renderQueue } from './queue.js';
import ComparisonViewer from './viewer.js';

const MODE_KEYS = { '1': 'side-by-side', '2': 'swipe', '3': 'blink', '4': 'diff' };

function $(id) {
    return document.getElementById(id);
}

function isFormTarget(target) {
    const tag = target?.tagName;
    return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
}

class ReviewApp {
    items = [];
    selectedId = null;
    templateFilter = '';
    statusFilter = 'all';
    viewOptions = { mode: 'side-by-side', zoom: 'fit', backdrop: 'dark' };
    toastTimer = null;

    constructor() {
        this.viewer = new ComparisonViewer($('viewer'), dims => {
            this.renderDimensions(dims);
        });
        this.shortcuts = {
            'a': () => this.decide('approve'),
            'enter': () => this.decide('approve'),
            'f': () => this.decide('flag'),
            'z': () => this.decide('reset'),
            'arrowleft': () => this.step(-1),
            'k': () => this.step(-1),
            'arrowright': () => this.step(1),
            'j': () => this.step(1),
            'b': () => this.toggleBlink(),
            ' ': () => this.toggleBlink()
        };
    }

    async start() {
        this.bindControls();
        await this.loadItems(fetchItems);
    }

    get visibleItems() {
        return this.items.filter(item => {
            const templateOk = !this.templateFilter
                || item.templateId === this.templateFilter;
            const statusOk = this.statusFilter === 'all'
                || item.status === this.statusFilter;
            return templateOk && statusOk;
        });
    }

    get currentItem() {
        return this.visibleItems.find(item => item.id === this.selectedId) ?? null;
    }

    bindControls() {
        $('template-filter').addEventListener('change', event => {
            this.templateFilter = event.target.value;
            this.ensureSelection();
            this.render();
        });
        $('status-filter').addEventListener('change', event => {
            this.statusFilter = event.target.value;
            this.ensureSelection();
            this.render();
        });
        $('rescan-btn').addEventListener('click', () => this.loadItems(rescanItems));
        $('prev-btn').addEventListener('click', () => this.step(-1));
        $('next-btn').addEventListener('click', () => this.step(1));
        $('approve-btn').addEventListener('click', () => this.decide('approve'));
        $('flag-btn').addEventListener('click', () => this.decide('flag'));
        $('undo-btn').addEventListener('click', () => this.decide('reset'));
        this.bindSegmented('mode-controls', 'mode');
        this.bindSegmented('zoom-controls', 'zoom');
        this.bindSegmented('backdrop-controls', 'backdrop');
        window.addEventListener('keydown', event => this.handleKeydown(event));
    }

    bindSegmented(containerId, optionKey) {
        const container = $(containerId);
        container.addEventListener('click', event => {
            const button = event.target.closest('button');
            if (!button) return;
            this.viewOptions[optionKey] = button.dataset[optionKey];
            this.renderStage();
        });
    }

    handleKeydown(event) {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (isFormTarget(event.target)) return;
        const key = event.key.toLowerCase();
        if (MODE_KEYS[key]) {
            this.viewOptions.mode = MODE_KEYS[key];
            this.renderStage();
            return;
        }
        const action = this.shortcuts[key];
        if (!action) return;
        event.preventDefault();
        void action();
    }

    async loadItems(loader) {
        try {
            this.items = await loader();
            this.renderTemplateOptions();
            this.ensureSelection();
            this.render();
        } catch (error) {
            this.showToast(error.message);
        }
    }

    ensureSelection() {
        const visible = this.visibleItems;
        if (visible.some(item => item.id === this.selectedId)) return;
        const firstPending = visible.find(item => item.status === 'pending');
        this.selectedId = (firstPending ?? visible[0])?.id ?? null;
    }

    renderTemplateOptions() {
        const select = $('template-filter');
        const templates = [...new Set(this.items.map(item => item.templateId))].sort();
        select.replaceChildren();
        const allOption = document.createElement('option');
        allOption.value = '';
        allOption.textContent = `All templates (${templates.length})`;
        select.append(allOption);
        for (const templateId of templates) {
            const option = document.createElement('option');
            option.value = templateId;
            option.textContent = templateId;
            select.append(option);
        }
        select.value = this.templateFilter;
    }

    render() {
        this.renderSummary();
        renderQueue($('queue'), this.visibleItems, this.selectedId, id => {
            this.selectedId = id;
            this.render();
        });
        this.renderStage();
    }

    renderSummary() {
        const counts = { pending: 0, approved: 0, flagged: 0 };
        for (const item of this.items) counts[item.status]++;
        $('summary').textContent = `${counts.pending} pending · `
            + `${counts.approved} approved · ${counts.flagged} flagged`;
    }

    renderStage() {
        const item = this.currentItem;
        $('empty-state').hidden = Boolean(item);
        $('review-pane').hidden = !item;
        if (!item) return renderEmptyState($('empty-state'), this.items);
        $('item-template').textContent = item.templateId;
        $('item-name').textContent = item.name;
        const badge = $('item-badge');
        badge.className = `badge ${item.status}`;
        badge.textContent = item.kind === 'new' && item.status === 'pending'
            ? 'new baseline'
            : item.status;
        $('item-dimensions').textContent = '';
        $('item-dimensions').className = 'dimensions';
        this.syncSegmented('mode-controls', 'mode');
        this.syncSegmented('zoom-controls', 'zoom');
        this.syncSegmented('backdrop-controls', 'backdrop');
        this.syncActionButtons(item);
        this.viewer.render(item, this.viewOptions);
    }

    syncSegmented(containerId, optionKey) {
        const buttons = $(containerId).querySelectorAll('button');
        for (const button of buttons) {
            button.classList.toggle(
                'active',
                button.dataset[optionKey] === this.viewOptions[optionKey]
            );
        }
    }

    syncActionButtons(item) {
        const visible = this.visibleItems;
        const index = visible.findIndex(entry => entry.id === item.id);
        $('prev-btn').disabled = index <= 0;
        $('next-btn').disabled = index < 0 || index >= visible.length - 1;
        $('approve-btn').disabled = item.status === 'approved';
        $('flag-btn').disabled = item.status === 'flagged';
        $('undo-btn').hidden = item.status === 'pending';
    }

    renderDimensions({ expected, actual }) {
        const element = $('item-dimensions');
        if (!actual) return;
        const mismatch = Boolean(expected && expected !== actual);
        element.className = mismatch ? 'dimensions mismatch' : 'dimensions';
        element.textContent = mismatch ? `${expected} → ${actual}` : actual;
    }

    step(delta) {
        const visible = this.visibleItems;
        const index = visible.findIndex(item => item.id === this.selectedId);
        const target = visible[index + delta];
        if (!target) return;
        this.selectedId = target.id;
        this.render();
    }

    toggleBlink() {
        const item = this.currentItem;
        if (!item) return;
        this.viewOptions.mode = 'blink';
        this.syncSegmented('mode-controls', 'mode');
        this.viewer.toggleBlink(item, this.viewOptions);
    }

    async decide(action) {
        const item = this.currentItem;
        if (!item) return;
        const handlers = { approve: approveItem, flag: flagItem, reset: resetItem };
        try {
            const updated = await handlers[action](item.id);
            this.replaceItem(updated);
            if (action !== 'reset') this.advanceToNextPending(item.id);
            this.ensureSelection();
            this.render();
            this.showToast(this.actionMessage(action, updated));
        } catch (error) {
            this.showToast(error.message);
        }
    }

    replaceItem(updated) {
        const index = this.items.findIndex(entry => entry.id === updated.id);
        if (index >= 0) this.items[index] = updated;
    }

    advanceToNextPending(currentId) {
        const visible = this.visibleItems;
        const currentIndex = visible.findIndex(entry => entry.id === currentId);
        const after = visible.slice(currentIndex + 1)
            .find(entry => entry.status === 'pending');
        const before = visible.slice(0, currentIndex)
            .find(entry => entry.status === 'pending');
        const next = after ?? before;
        if (next) this.selectedId = next.id;
    }

    actionMessage(action, item) {
        const labels = {
            approve: `Approved ${item.name}`,
            flag: `Flagged ${item.name} as regression`,
            reset: `Restored ${item.name} to pending`
        };
        return labels[action];
    }

    showToast(message) {
        const toast = $('toast');
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
    }
}

void new ReviewApp().start();
