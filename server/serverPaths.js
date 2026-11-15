import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repositoryRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), '..'
);

const platformConfigHomes = {
    win32: () => process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming'),
    darwin: () => path.join(os.homedir(), 'Library', 'Application Support')
};

function configHome() {
    const platformHome = platformConfigHomes[process.platform];
    if (platformHome) return platformHome();
    return process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
}

export function defaultDataPath() {
    return process.env.CARD_MAGICIAN_SERVER_DATA
        || path.join(configHome(), 'card-magician-server');
}

export function getServerFiles(dataPath) {
    return {
        data: dataPath,
        config: path.join(dataPath, 'config.json'),
        devices: path.join(dataPath, 'devices.json'),
        invitations: path.join(dataPath, 'invitations.json'),
        appData: path.join(dataPath, 'app-data')
    };
}
