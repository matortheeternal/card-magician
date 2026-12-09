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
            if (this.closest('sl-tab-panel').active) this.activate();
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
        return this.closest('#workspace-tabs');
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
        this.on('sl-selection-change', event => {
            if (event.target !== this.navigation.firstElementChild) return;
            this.selectNavItem(event.detail.selection[0]?.dataset.tabId);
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
        this.workspaceTabs.show('settings');
    }

    activate(section) {
        if (this.#project !== window.activeProject || !this.activeNavItem) {
            this.#project = window.activeProject;
            this.activeNavItem = null;
            this.renderNav();
        }
        if (this.activeNavItem
            && (!section || section === this.activeNavItem.dataset.tabId)) {
            this.contentContainer.firstElementChild?.activate?.();
            return;
        }
        const saved = window.activeGame?.config.get('lastSettingsTab');
        this.selectNavItem(section ?? saved);
        if (this.activeNavItem) return;
        const first = this.navigation.querySelector('sl-tree-item');
        this.selectNavItem(first?.dataset.tabId);
    }

    selectNavItem(id) {
        if (!id) return;
        const itemSelector = `[data-tab-id="${CSS.escape(id)}"]`;
        const navItem = this.navigation.querySelector(itemSelector);
        if (!navItem || navItem === this.activeNavItem) return;
        this.activeNavItem?.removeAttribute('selected');
        this.activeNavItem = navItem;
        navItem.setAttribute('selected', '');
        let parent = navItem.parentElement;
        while (parent.tagName === 'SL-TREE-ITEM') {
            parent.expanded = true;
            parent = parent.parentElement;
        }
        this.title.textContent = navItem.firstChild.textContent;
        this.contentContainer.replaceChildren(document.createElement(id));
        this.contentContainer.scrollTop = 0;
        window.activeGame?.config.set('lastSettingsTab', id);
        if (this.navigation.classList.contains('open')) popState();
    }

    renderBadge(item, tab) {
        item.querySelector(':scope > sl-badge')?.remove();
        const value = tab.badge();
        if (!value) return;
        const badge = document.createElement('sl-badge');
        badge.variant = 'primary';
        badge.pill = true;
        badge.textContent = value;
        item.insertBefore(badge, item.firstChild.nextSibling);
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
        const tree = document.createElement('sl-tree');
        const items = new Map();
        const badgedItems = [];
        for (const tab of getSettingsTabs()) {
            const item = document.createElement('sl-tree-item');
            item.textContent = tab.label;
            item.dataset.tabId = tab.id;
            const parent = tab.parentId ? items.get(tab.parentId) : tree;
            parent.appendChild(item);
            items.set(tab.id, item);
            badgedItems.push([item, tab]);
        }
        this.watchBadges(badgedItems);
        for (const branch of tree.querySelectorAll('sl-tree-item:has(> sl-tree-item)'))
            branch.expanded = true;
        this.navigation.replaceChildren(tree);
    }

    render() {
        this.innerHTML = `
            <nav class="navigation drawer-left"></nav>
            <div class="settings-pane">
                <header class="settings-title">
                    <sl-icon-button class="nav-toggle" name="list"
                        label="${L`Settings sections`}"
                        data-click-action="toggleNav">
                    </sl-icon-button>
                    <h1></h1>
                </header>
                <div class="content-container"></div>
            </div>`;
    }
}

customElements.define('cm-settings-workspace', SettingsWorkspace);
