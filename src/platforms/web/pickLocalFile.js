const ALL_FILES = '*';

function acceptedExtensions(filters = []) {
    const extensions = filters.flatMap(filter => filter.extensions);
    if (!extensions.length || extensions.includes(ALL_FILES)) return '';
    return extensions.map(extension => `.${extension}`).join(',');
}

export function pickLocalFile(filters) {
    return new Promise(resolve => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = acceptedExtensions(filters);
        input.hidden = true;
        const finish = file => {
            input.remove();
            resolve(file);
        };
        input.addEventListener('change', () => finish(input.files[0]));
        input.addEventListener('cancel', () => finish(undefined));
        document.body.append(input);
        input.click();
    });
}
