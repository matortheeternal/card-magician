import { dialogSystem } from '../../../ui/systems/dialogSystem.js';
import ProjectLibraryDialog from './ProjectLibraryDialog.js';

const L = localize('project-dialogs');

const saveErrorMessages = {
    EEXIST: () => L`A project with that name already exists.`,
    INVALID_NAME: () => L`Enter a project name using letters, numbers, or spaces.`,
    NO_PROJECT_FOLDER: () => L`The server has no project folder configured.`
};

export function chooseProject(library, title) {
    return dialogSystem.show(new ProjectLibraryDialog(library, title));
}

async function reserveProjectPath(library, name) {
    try {
        return await library.createProjectPath(name);
    } catch (error) {
        const message = saveErrorMessages[error.code];
        if (!message) throw error;
        await dialogSystem.alert(message());
        return undefined;
    }
}

export async function chooseProjectSaveLocation(library, title, suggestedName) {
    const name = await dialogSystem.prompt(L`Project name`, {
        title, defaultValue: suggestedName, confirmLabel: L`Save`
    });
    if (!name?.trim()) return undefined;
    return reserveProjectPath(library, name);
}
