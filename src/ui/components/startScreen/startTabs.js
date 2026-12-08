import platform from '../../../shared/platformAdapter.js';

const L = localize('start-screen');

function startTab(id, label, tagName = 'cm-under-construction') {
    return { id, label, tagName };
}

export function getStartTabs() {
    return [
        startTab('projects', L`Projects`, 'cm-project-select'),
        ...(platform.canHostRemoteServer
            ? [startTab('remote-design', L`Remote Design`, 'cm-remote-design-settings')]
            : []),
        startTab('customize', L`Customize`, 'cm-start-customize'),
        startTab('extensions', L`Extensions`, 'cm-extension-settings'),
        startTab('learn', L`Learn`)
    ];
}
