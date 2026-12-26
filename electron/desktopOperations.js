import { launchTerminal } from './git/launchTerminal.js';

export function createDesktopOperations({ auth, git, publishing, files }) {
    return {
        isCredentialEncryptionAvailable: () => auth.isEncryptionAvailable(),
        listConnectedAccounts: () => auth.listAccounts(),
        connectAccountWithToken: (provider, token) =>
            auth.connectWithToken(provider, token),
        disconnectAccount: provider => auth.disconnect(provider),
        startGitHubDeviceFlow: clientId => auth.startGitHubDeviceFlow(clientId),
        pollGitHubDeviceFlow: (deviceCode, clientId) =>
            auth.pollGitHubDeviceFlow(deviceCode, clientId),
        startNetlifyLogin: clientId => auth.startNetlifyLogin(clientId),
        getCloudflareTokenUrl: () => auth.getCloudflareTokenUrl(),
        gitCheckAvailable: executable => git.checkAvailability(executable),
        gitStatus: dir => git.getStatus(files.absolute(dir)),
        gitInit: (dir, options) => git.init(files.absolute(dir), options),
        gitSetRemote: (dir, url) => git.setRemote(files.absolute(dir), url),
        gitCommit: (dir, options) =>
            git.commit(files.absolute(dir), options),
        gitFetch: dir => git.fetch(files.absolute(dir)),
        gitSync: (dir, options) =>
            git.sync(files.absolute(dir), options),
        gitHistory: (dir, limit) =>
            git.getHistory(files.absolute(dir), limit),
        gitRestoreFile: (dir, hash, file) =>
            git.restoreFile(files.absolute(dir), hash, file),
        gitRestoreCheckpoint: (dir, hash) =>
            git.restoreCheckpoint(files.absolute(dir), hash),
        gitConflictVersions: (dir, file) =>
            git.getConflictVersions(files.absolute(dir), file),
        gitResolveConflict: (dir, file, choice) =>
            git.resolveConflict(files.absolute(dir), file, choice),
        gitUpdateIgnore: (dir, options) =>
            git.updateGitIgnore(files.absolute(dir), options),
        openTerminal: (dir, executable) =>
            launchTerminal(files.absolute(dir), executable),
        publishProject: options => publishing.publish({
            ...options,
            projectDir: files.absolute(options.projectDir)
        }),
        createCardYard: options => publishing.createCardYard(options),
        getHubBuildStatus: options => publishing.getHubBuildStatus(options)
    };
}
