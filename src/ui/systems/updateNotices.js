export function showUpdateNotice(notice) {
    let notices = document.querySelector('.update-notices');
    if (!notices) {
        notices = document.createElement('section');
        notices.className = 'update-notices';
        document.body.append(notices);
    }
    notices.append(notice);
}
