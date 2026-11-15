import ConfirmDialog from '../../../ui/dialogs/ConfirmDialog.js';
import './ProjectList.js';

const L = localize('project-library-dialog');

export default class ProjectLibraryDialog extends ConfirmDialog {
    constructor(library, title) {
        super('', { title, confirmLabel: L`Open` });
        this.library = library;
    }

    get canAccept() {
        return Boolean(this.projectList?.selectedPath);
    }

    get result() {
        return this.confirmed ? this.projectList.selectedPath : undefined;
    }

    createContent() {
        this.projectList = document.createElement('cm-project-list');
        this.projectList.library = this.library;
        const list = this.projectList;
        list.addEventListener('cm-project-list-change', () => this.update());
        list.addEventListener('cm-project-list-activate', () => this.accept());
        return this.projectList;
    }

    render() {
        super.render();
        this.element.classList.add('project-library-dialog');
        this.update();
    }

    update() {
        this.acceptButton.disabled = !this.canAccept;
    }

    accept() {
        if (this.canAccept) super.accept();
    }
}
