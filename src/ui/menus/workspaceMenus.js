import EditMenu from './EditMenu.js';
import ExportMenu from './ExportMenu.js';
import FileMenu from './FileMenu.js';

export const editMenu = new EditMenu();
export const workspaceMenus = [new FileMenu(), editMenu, new ExportMenu()];
