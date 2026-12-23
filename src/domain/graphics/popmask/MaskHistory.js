const HISTORY_LIMIT = 20;

export default class MaskHistory {
    #undoStack = [];
    #redoStack = [];

    get canUndo() {
        return this.#undoStack.length > 0;
    }

    get canRedo() {
        return this.#redoStack.length > 0;
    }

    record(alpha) {
        this.#undoStack.push(alpha);
        if (this.#undoStack.length > HISTORY_LIMIT) this.#undoStack.shift();
        this.#redoStack = [];
    }

    undo(current) {
        if (!this.canUndo) return null;
        this.#redoStack.push(current);
        return this.#undoStack.pop();
    }

    redo(current) {
        if (!this.canRedo) return null;
        this.#undoStack.push(current);
        return this.#redoStack.pop();
    }
}
