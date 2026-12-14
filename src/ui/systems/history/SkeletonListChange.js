import HistoryEntry from './HistoryEntry.js';
import { flushPendingCardEdits } from '../cardEditingSystem.js';

const SKELETON_EVENTS = ['cm-skeleton-slots-created', 'cm-skeleton-slots-deleted'];

export default class SkeletonListChange extends HistoryEntry {
    static supports(event) {
        return SKELETON_EVENTS.includes(event?.type)
            && Array.isArray(event.detail?.slots)
            && event.detail.slots.length > 0;
    }

    constructor(project, event) {
        super();
        this.project = project;
        this.slots = [...new Set(event.detail.slots)];
        this.creating = event.type === 'cm-skeleton-slots-created';
    }

    preparePositions(skeleton) {
        if (this.positions) return;
        this.positions = this.slots.map((slot, offset) => ({
            slot,
            index: this.creating
                ? skeleton.slots.length + offset
                : skeleton.slots.indexOf(slot)
        })).sort((a, b) => a.index - b.index);
        if (this.positions.some(({ index }) => index < 0))
            throw new Error('Cannot delete a skeleton slot outside this project.');
    }

    insert(skeleton) {
        for (const { slot, index } of this.positions)
            skeleton.slots.splice(index, 0, slot);
    }

    remove(skeleton) {
        const targets = new Set(this.slots);
        skeleton.slots = skeleton.slots.filter(slot => !targets.has(slot));
    }

    async change(forward) {
        if (window.activeProject !== this.project)
            throw new Error('Cannot replay skeleton history in another project.');
        await flushPendingCardEdits();
        const skeleton = this.project.ensureSkeleton();
        this.preparePositions(skeleton);
        if (this.creating === forward) this.insert(skeleton);
        if (this.creating !== forward) this.remove(skeleton);
        await this.project.saveSkeleton();
        changed(this.project, 'skeleton');
        await flushPendingCardEdits();
        return true;
    }

    replay() {
        return this.change(true);
    }

    revert() {
        return this.change(false);
    }
}
