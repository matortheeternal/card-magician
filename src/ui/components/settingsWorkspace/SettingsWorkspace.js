import ReactiveComponent from '../ReactiveComponent.js';
import { onActiveProjectChanged } from '../../../domain/projects/projectManager.js';
import { getSettingsTabs } from '../../settings/settingsRegistry.js';
import { registerPendingSave } from '../../../lifecycle.js';
import { popState, pushState, registerState } from '../../systems/navigationSystem.js';
import { bindDrawerSwipe } from '../../systems/drawerSwipe.js';

const L = localize('settings');
const report = createReporter({ unit: 'SettingsWorkspace' });

export default class SettingsWorkspace extends ReactiveComponent {
    #project;
    activeNavItem;

    constructor() {
        super();
        this.saveProject = this.saveProject.debounce(0);
    }

    connectedCallback() {
        this.render();
        this.bind();
        this.unregisterSave = registerPendingSave(this.saveProject);
        this.unsubscribeProject = onActiveProjectChanged(() => {
            if (this.closest('ltc-view').active) this.activate();
        });
    }

    disconnectedCallback() {
        this.unwatchBadges?.();
        this.unsubscribeProject?.();
        this.unregisterSave?.();
        this.unbindSwipe?.();
        super.disconnectedCallback();
    }

    get workspaceTabs() {
        return document.querySelector('#workspace-tabs');
    }

    get contentContainer() {
        return this.querySelector('.content-container');
    }

    get title() {
        return this.querySelector('.settings-title h1');
    }

    get navigation() {
        return this.querySelector('.navigation');
    }

    bind() {
        this.on('ltc-selection-change', event => {
            if (event.target !== this.navigation.firstElementChild) return;
            this.selectNavItem(event.detail.selection[0]);
        });
        this.on('project-changed', () => {
            this.saveProject(window.activeProject).catch(error => report('save', error));
        });
        this.handleEvents('click', {
            toggleNav: () => this.toggleNav(),
            navigate: event => {
                event.preventDefault();
                this.selectNavItem(event.target.closest('[data-page-id]').dataset.pageId);
            }
        });
        registerState('settings-nav', {
            onEnter: () => this.navigation.classList.add('open'),
            onExit: () => this.navigation.classList.remove('open')
        });
        this.unbindSwipe = bindDrawerSwipe(this.navigation, {
            direction: 'left',
            onClose: () => popState()
        });
    }

    toggleNav() {
        if (this.navigation.classList.contains('open')) return popState();
        pushState('settings-nav');
    }

    saveProject(project) {
        return project?.save();
    }

    open(section) {
        this.activate(section);
        this.workspaceTabs.value = 'settings';
    }

    activate(section) {
        if (this.#project !== window.activeProject || !this.activeNavItem) {
            this.#project = window.activeProject;
            this.activeNavItem = null;
            this.renderNav();
        }
        if (this.activeNavItem
            && (!section || section === this.activeNavItem.value)) {
            this.contentContainer.firstElementChild?.activate?.();
            return;
        }
        const saved = window.activeGame?.config.get('lastSettingsTab');
        this.selectNavItem(section ?? saved);
        if (this.activeNavItem) return;
        const first = this.navigation.querySelector('ltc-tree-item');
        this.selectNavItem(first?.value);
    }

    selectNavItem(id) {
        if (!id) return;
        const itemSelector = `ltc-tree-item[value="${CSS.escape(id)}"]`;
        const navItem = this.navigation.querySelector(itemSelector);
        if (!navItem || navItem === this.activeNavItem) return;
        this.activeNavItem?.deselect();
        this.activeNavItem = navItem;
        navItem.select();
        for (let parent = navItem.parentElement.closest('ltc-tree-item');
            parent;
            parent = parent.parentElement.closest('ltc-tree-item'))
            parent.expanded = true;
        this.title.textContent = navItem.getTextLabel();
        this.contentContainer.replaceChildren(document.createElement(id));
        this.contentContainer.scrollTop = 0;
        window.activeGame?.config.set('lastSettingsTab', id);
        if (this.navigation.classList.contains('open')) popState();
    }

    renderBadge(item, tab) {
        const body = item.querySelector(':scope > [data-slot="body"]') ?? item;
        body.querySelector(':scope > ltc-badge')?.remove();
        const value = tab.badge();
        if (!value) return;
        const badge = document.createElement('ltc-badge');
        badge.color = 'primary';
        badge.pill = true;
        badge.textContent = value;
        body.append(badge);
    }

    watchBadges(badgedItems) {
        this.unwatchBadges?.();
        const unwatchers = badgedItems.map(([item, tab]) => {
            this.renderBadge(item, tab);
            return tab.watchBadge(() => this.renderBadge(item, tab));
        });
        this.unwatchBadges = () => unwatchers.forEach(unwatch => unwatch());
    }

    renderNav() {
        const tree = document.createElement('ltc-tree');
        this.navigation.replaceChildren(tree);
        const items = new Map();
        const badgedItems = [];
        for (const tab of getSettingsTabs()) {
            const item = document.createElement('ltc-tree-item');
            item.textContent = tab.label;
            item.value = tab.id;
            item.dataset.tabId = tab.id;
            const parent = tab.parentId ? items.get(tab.parentId) : tree;
            parent.append(item);
            items.set(tab.id, item);
            badgedItems.push([item, tab]);
        }
        this.watchBadges(badgedItems);
        for (const branch of tree.querySelectorAll('ltc-tree-item:has(ltc-tree-item)'))
            branch.expanded = true;
    }

    render() {
        this.innerHTML = `
            <nav class="navigation drawer-left"></nav>
            <div class="settings-pane">
                <header class="settings-title">
                    <ltc-button variant="icon" class="nav-toggle"
                        aria-label="${L`Settings sections`}"
                        data-click-action="toggleNav">
                        <ltc-icon name="list"></ltc-icon>
                    </ltc-button>
                    <h1></h1>
                </header>
                <div class="content-container"></div>
            </div>`;
    }
}

customElements.define('cm-settings-workspace', SettingsWorkspace);
