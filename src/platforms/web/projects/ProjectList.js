import ReactiveComponent from '../../../ui/components/ReactiveComponent.js';

const L = localize('project-list');

function describeLocation({ folder, location }) {
    return [folder, location].filter(Boolean).join(' / ');
}

function byMostRecent(left, right) {
    return right.modifiedAt - left.modifiedAt;
}

export default class ProjectList extends ReactiveComponent {
    library = null;
    selectedPath = null;
    #projects = [];

    connectedCallback() {
        this.render();
        this.bind();
        void this.load();
    }

    get list() {
        return this.querySelector('ul');
    }

    get status() {
        return this.querySelector('p');
    }

    bind() {
        this.list.addEventListener('click', event => this.onClick(event));
        this.list.addEventListener('dblclick', event => this.onActivate(event));
    }

    async load() {
        try {
            this.#projects = (await this.library.listProjects()).sort(byMostRecent);
            this.renderProjects();
        } catch (error) {
            this.showStatus(error.message);
        }
    }

    projectAt(event) {
        const item = event.target.closest('li[data-index]');
        return item ? this.#projects[Number(item.dataset.index)] : null;
    }

    onClick(event) {
        const project = this.projectAt(event);
        if (project) this.select(project);
    }

    onActivate(event) {
        const project = this.projectAt(event);
        if (!project) return;
        this.select(project);
        this.emit('cm-project-list-activate');
    }

    select(project) {
        this.selectedPath = project.path;
        for (const item of this.list.children)
            item.toggleAttribute('aria-selected', item.dataset.path === project.path);
        this.emit('cm-project-list-change');
    }

    showStatus(message) {
        this.status.textContent = message;
        this.status.hidden = !message;
    }

    renderProject(project, index) {
        const item = document.createElement('li');
        item.dataset.index = String(index);
        item.dataset.path = project.path;
        item.setAttribute('role', 'option');
        const name = document.createElement('strong');
        name.textContent = project.name;
        const location = document.createElement('small');
        location.textContent = describeLocation(project);
        item.append(name, location);
        return item;
    }

    renderProjects() {
        this.list.replaceChildren(...this.#projects.map((project, index) => {
            return this.renderProject(project, index);
        }));
        const empty = L`No projects were found in the server's project folders.`;
        this.showStatus(this.#projects.length ? '' : empty);
    }

    render() {
        this.innerHTML = (
            `<ul role="listbox" aria-label="${L`Projects`}"></ul>
            <p>${L`Loading…`}</p>`
        );
    }
}

customElements.define('cm-project-list', ProjectList);
