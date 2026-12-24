const LINE_BREAK = /\r?\n/;
const COPYRIGHT_LINE = /^\s*(copyright\b|\(c\)|©)/i;
const TITLE_LENGTH = 40;

function isPreamble(line) {
    return !line.trim() || COPYRIGHT_LINE.test(line) || line.trim().length < TITLE_LENGTH;
}

function preambleLines(lines) {
    const start = lines.findIndex(line => !isPreamble(line));
    return start === -1 ? lines : lines.slice(0, start);
}

export function copyrightLines(text) {
    return preambleLines(text.split(LINE_BREAK))
        .filter(line => COPYRIGHT_LINE.test(line))
        .map(line => line.trim());
}
