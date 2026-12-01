export function showUpdateNotice(notice) {
    let notices = document.querySelector('.update-notices');
    if (!notices) {
        notices = document.createElement('section');
        notices.className = 'update-notices';
        if (document.querySelector('cm-start-screen'))
            notices.classList.add('startup-updates');
        document.body.append(notices);
    }
    notices.append(notice);
}

export function showWorkspaceUpdateNotices() {
    const notices = document.querySelector('.startup-updates');
    if (!notices) return;
    notices.classList.remove('startup-updates');
    for (const notice of notices.children) notice.render();
}
