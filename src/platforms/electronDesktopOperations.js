export function createDesktopOperations(call) {
    return {
        isCredentialEncryptionAvailable() {
            return call('isCredentialEncryptionAvailable');
        },
        listConnectedAccounts() {
            return call('listConnectedAccounts');
        },
        connectAccountWithToken(provider, token) {
            return call('connectAccountWithToken', provider, token);
        },
        disconnectAccount(provider) {
            return call('disconnectAccount', provider);
        },
        startGitHubDeviceFlow(clientId) {
            return call('startGitHubDeviceFlow', clientId);
        },
        pollGitHubDeviceFlow(deviceCode, clientId) {
            return call('pollGitHubDeviceFlow', deviceCode, clientId);
        },
        startNetlifyLogin(clientId) {
            return call('startNetlifyLogin', clientId);
        },
        getCloudflareTokenUrl() {
            return call('getCloudflareTokenUrl');
        },
        gitCheckAvailable(executable) {
            return call('gitCheckAvailable', executable);
        },
        gitStatus(dir) {
            return call('gitStatus', dir);
        },
        gitInit(dir, options) {
            return call('gitInit', dir, options);
        },
        gitSetRemote(dir, url) {
            return call('gitSetRemote', dir, url);
        },
        gitCommit(dir, options) {
            return call('gitCommit', dir, options);
        },
        gitFetch(dir) {
            return call('gitFetch', dir);
        },
        gitSync(dir, options) {
            return call('gitSync', dir, options);
        },
        gitHistory(dir, limit) {
            return call('gitHistory', dir, limit);
        },
        gitRestoreFile(dir, hash, file) {
            return call('gitRestoreFile', dir, hash, file);
        },
        gitRestoreCheckpoint(dir, hash) {
            return call('gitRestoreCheckpoint', dir, hash);
        },
        gitConflictVersions(dir, file) {
            return call('gitConflictVersions', dir, file);
        },
        gitResolveConflict(dir, file, choice) {
            return call('gitResolveConflict', dir, file, choice);
        },
        gitUpdateIgnore(dir, options) {
            return call('gitUpdateIgnore', dir, options);
        },
        openTerminal(dir, executable) {
            return call('openTerminal', dir, executable);
        },
        publishProject(options) {
            return call('publishProject', options);
        },
        createCardYard(options) {
            return call('createCardYard', options);
        },
        getHubBuildStatus(options) {
            return call('getHubBuildStatus', options);
        }
    };
}
