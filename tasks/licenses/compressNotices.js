import zlib from 'node:zlib';

function withoutText({ text, ...notice }) {
    return notice;
}

export function compressNotices(notices) {
    const texts = JSON.stringify(notices.map(notice => notice.text));
    return {
        packages: notices.map(withoutText),
        licenses: zlib.deflateRawSync(texts, { level: 9 }).toString('base64')
    };
}
