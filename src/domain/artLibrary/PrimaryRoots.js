export default class PrimaryRoots {
    #rootIds;

    constructor(rootIds = {}) {
        this.#rootIds = new Map(Object.entries(rootIds));
    }

    isPrimary(project, root) {
        return this.#rootIds.get(project.filePath) === root.id;
    }

    toggle(project, root) {
        if (this.isPrimary(project, root)) {
            this.#rootIds.delete(project.filePath);
            return;
        }
        this.#rootIds.set(project.filePath, root.id);
    }

    forget(root) {
        for (const [filePath, rootId] of this.#rootIds)
            if (rootId === root.id) this.#rootIds.delete(filePath);
    }

    save() {
        return Object.fromEntries(this.#rootIds);
    }
}
