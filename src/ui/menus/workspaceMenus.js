import EditMenu from './EditMenu.js';
import ExportMenu from './ExportMenu.js';
import FileMenu from './FileMenu.js';
import VersionControlMenu from './VersionControlMenu.js';
import platform from '../../shared/platformAdapter.js';

export const editMenu = new EditMenu();
export const versionControlMenu = platform.canUseVersionControl
    ? new VersionControlMenu()
    : null;
export const workspaceMenus = [
    new FileMenu(),
    editMenu,
    new ExportMenu(),
    ...(versionControlMenu ? [versionControlMenu] : [])
];
