import { readRecentProjects } from '../../../domain/game/appConfig.js';
import { getGames } from '../../../domain/game/gameManager.js';
import {
    getCardImageImportGames
} from '../../../domain/import/images/importCardImages.js';

const L = localize('project-select');
const PATH_SEPARATOR_PATTERN = /[\/\\]/;
const IMPORT_EVENTS = {
    mse: 'cm-project-select-import',
    images: 'cm-project-select-import-images'
};
const PROJECT_EXTENSION_PATTERN = /\.cmproj$/i;

function describeProject({ filePath, title, openedAt = 0 }, game) {
    const filename = filePath.split(PATH_SEPARATOR_PATTERN).pop();
    return {
        filePath,
        openedAt,
        gameName: L([game.name]),
        icon: game.icon ? game.directory.url(game.icon) : null,
        name: title || filename.replace(PROJECT_EXTENSION_PATTERN, ''),
        location: filePath.slice(0, -filename.length - 1)
    };
}

async function readGameProjects(game) {
    const projects = await readRecentProjects(game.id);
    return projects.map(project => describeProject(project, game));
}

function byMostRecentlyOpened(a, b) {
    return b.openedAt - a.openedAt;
}

function matchesSearch(project, searchText) {
    const fields = [project.name, project.location, project.gameName];
    return fields.some(field => field.toLowerCase().includes(searchText));
}

export default class ProjectSelect extends ReactiveComponent {
    #projects = [];

    connectedCallback() {
        this.render();
        this.bind();
        void this.loadProjects();
    }

    get projectList() {
        return this.querySelector('ul');
    }

    get emptyState() {
        return this.querySelector(':scope > p');
    }

    get searchInput() {
        return this.querySelector('ltc-input');
    }

    get searchText() {
        return this.searchInput.value.trim().toLowerCase();
    }

    get visibleProjects() {
        const { searchText } = this;
        return this.#projects.filter(project => matchesSearch(project, searchText));
    }

    get emptyMessage() {
        return this.#projects.length
            ? L`No projects match your search.`
            : L`No recent projects yet.`;
    }

    bind() {
        this.handleEvents('click', {
            newProject: () => this.emit('cm-project-select-new'),
            openProject: () => this.emit('cm-project-select-browse'),
            openRecent: event => this.openRecent(event.target),
            openSearch: () => this.openSearch(),
            closeSearch: () => this.closeSearch()
        });
        this.on('ltc-select', event => {
            const importEvent = IMPORT_EVENTS[event.detail.item.value];
            if (importEvent) this.emit(importEvent);
        });
        this.on('input', () => this.renderProjects());
        this.on('keydown', event => {
            if (event.key === 'Escape' && this.hasAttribute('data-search-open'))
                this.closeSearch();
        });
    }

    openSearch() {
        this.setAttribute('data-search-open', '');
        this.searchInput.focus();
    }

    closeSearch() {
        this.removeAttribute('data-search-open');
        if (!this.searchInput.value) return;
        this.searchInput.value = '';
        this.renderProjects();
    }

    openRecent(target) {
        const { filePath } = target.closest('[data-file-path]').dataset;
        this.emit('cm-project-select-open', { filePath });
    }

    async readProjects() {
        const gameProjects = await Promise.all(getGames().map(readGameProjects));
        return gameProjects.flat().sort(byMostRecentlyOpened);
    }

    async loadProjects() {
        this.#projects = await this.readProjects();
        this.renderProjects();
    }

    createText(tagName, text) {
        const element = document.createElement(tagName);
        element.textContent = text;
        return element;
    }

    createImageIcon(url) {
        return Object.assign(document.createElement('img'), { src: url, alt: '' });
    }

    createFallbackIcon() {
        return Object.assign(document.createElement('ltc-icon'), { name: 'collection' });
    }

    createIcon(url) {
        return url ? this.createImageIcon(url) : this.createFallbackIcon();
    }

    renderProject(project) {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'plain-button';
        button.dataset.clickAction = 'openRecent';
        button.dataset.filePath = project.filePath;
        button.append(
            this.createIcon(project.icon),
            this.createText('strong', project.name),
            this.createText('small', project.gameName),
            this.createText('small', project.location)
        );
        item.append(button);
        return item;
    }

    renderProjects() {
        const projects = this.visibleProjects;
        this.projectList.replaceChildren(...projects.map(project => {
            return this.renderProject(project);
        }));
        this.emptyState.textContent = this.emptyMessage;
        this.emptyState.hidden = projects.length > 0;
    }

    get cardImagesItem() {
        if (!getCardImageImportGames().length) return '';
        return `<ltc-menu-item value="images">${L`Card Images`}</ltc-menu-item>`;
    }

    render() {
        this.innerHTML = (
            `<header>
                <ltc-button variant="icon" class="search-toggle"
                    aria-label="${L`Search projects`}" data-click-action="openSearch">
                    <ltc-icon name="search"></ltc-icon>
                </ltc-button>
                <ltc-input type="search" clearable
                    placeholder="${L`Search projects`}"
                    aria-label="${L`Search projects`}">
                    <ltc-icon data-slot="prefix" name="search"></ltc-icon>
                </ltc-input>
                <ltc-button variant="icon" class="search-close"
                    aria-label="${L`Close search`}" data-click-action="closeSearch">
                    <ltc-icon name="x-lg"></ltc-icon>
                </ltc-button>
                <ltc-button color="primary" data-click-action="newProject">
                    ${L`New`}
                </ltc-button>
                <ltc-button data-click-action="openProject">
                    ${L`Open`}
                </ltc-button>
                <ltc-dropdown placement="bottom-end">
                    <ltc-button data-slot="trigger" caret>${L`Import`}</ltc-button>
                    <ltc-menu>
                        <ltc-menu-item value="mse">${L`MSE Set`}</ltc-menu-item>
                        ${this.cardImagesItem}
                    </ltc-menu>
                </ltc-dropdown>
            </header>
            <p class="text-muted" hidden></p>
            <ul aria-label="${L`Recent projects`}"></ul>`
        );
    }
}

customElements.define('cm-project-select', ProjectSelect);
