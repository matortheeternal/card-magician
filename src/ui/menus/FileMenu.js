import { registerHotkey } from '../systems/hotkeyBindings.js';
import ReactiveMenu from './ReactiveMenu.js';
import { executeAction } from '../systems/actionSystem.js';
import { exitApp } from '../../lifecycle.js';
import { openProject } from '../../domain/projects/projectManager.js';
import platform from '../../shared/platformAdapter.js';

const L = localize('title-bar');

const newProject = registerHotkey(
    'project', 'new-project', () => L`New`, 'Ctrl+N',
    () => executeAction('new-project')
);
const open = registerHotkey(
    'project', 'open-project', () => L`Open`, 'Ctrl+O',
    () => executeAction('open-project')
);
const save = registerHotkey(
    'project', 'save-project', () => L`Save`, 'Ctrl+S',
    () => executeAction('save-project')
);
const print = registerHotkey(
    'project', 'print', () => L`Print`, 'Ctrl+P',
    () => executeAction('print-project')
);

const pathRegex = /[\/\\]/;

export default class FileMenu extends ReactiveMenu {
    id = 'file';
    title = L`File`;

    constructor() {
        super();
        this.createProjectItem = this.createProjectItem.bind(this);
    }

    createProjectItem(project) {
        const filename = project.filePath.split(pathRegex).pop();
        return this.menuItem(
            project.title || filename,
            () => openProject(project.filePath)
        );
    }

    get items() {
        return [
            this.hotkeyItem(newProject),
            this.hotkeyItem(open),
            this.hotkeyItem(save),
            this.menuItemGroup(
                L`Recent projects`,
                () => activeGame?.config?.recentProjects.map(this.createProjectItem) ?? []
            ),
            this.DIVIDER,
            this.desktopMenuItem(
                L`Import MSE set`,
                () => executeAction('import-mse-set')
            ),
            ...this.cardImageItems,
            this.menuItem(
                L`Export current card`,
                () => executeAction('export-card-image')
            ),
            this.hotkeyItem(print, { desktopOnly: true }),
            ...this.exitItems
        ];
    }

    get cardImageItems() {
        if (!platform.canRunCardReader || !activeGame?.cardImageImporter) return [];
        return [
            this.desktopMenuItem(
                L`Import card images…`,
                () => executeAction('import-card-images')
            )
        ];
    }

    get exitItems() {
        if (!platform.canQuit) return [];
        return [
            this.DIVIDER,
            this.desktopMenuItem(L`Exit`, () => exitApp().catch(() => {}))
        ];
    }
}
