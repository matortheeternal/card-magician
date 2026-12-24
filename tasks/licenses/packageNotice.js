import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LICENSE_FILE = /^(licen[sc]e|copying|notice)/i;
const README_FILE = /^readme/i;
const LICENSE_HEADING = /^#{1,6}\s+licen[sc]/i;
const HEADING = /^#{1,6}\s/;
const LINE_BREAK = /\r?\n/;

const templatesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'templates');

function filesMatching(dir, pattern) {
    return fs.readdirSync(dir)
        .filter(name => pattern.test(name))
        .filter(name => fs.statSync(path.join(dir, name)).isFile())
        .sort();
}

function readFile(dir, name) {
    return { name, text: fs.readFileSync(path.join(dir, name), 'utf8') };
}

function licenseFiles(dir) {
    return filesMatching(dir, LICENSE_FILE).map(name => readFile(dir, name));
}

function licenseSection(markdown) {
    const lines = markdown.split(LINE_BREAK);
    const start = lines.findIndex(line => LICENSE_HEADING.test(line));
    if (start === -1) return null;
    const length = lines.slice(start + 1).findIndex(line => HEADING.test(line));
    const end = length === -1 ? lines.length : start + 1 + length;
    return lines.slice(start, end).join('\n').trim();
}

function readmeLicenseFiles(dir) {
    const [readme] = filesMatching(dir, README_FILE);
    const section = readme && licenseSection(readFile(dir, readme).text);
    return section ? [{ name: `${readme} (license section)`, text: section }] : [];
}

function templateFile(manifest, license) {
    const file = path.join(templatesDir, `${license}.txt`);
    if (!fs.existsSync(file)) {
        const pkg = `${manifest.name}@${manifest.version}`;
        throw new Error(`${pkg} has no license file and no template exists for `
            + `"${license}". Add tasks/licenses/templates/${license}.txt.`);
    }
    return { name: `${license} (standard text)`, text: fs.readFileSync(file, 'utf8') };
}

function licenseOf(manifest) {
    return manifest.license?.type ?? manifest.license ?? 'UNKNOWN';
}

function fallbackFiles(dir, manifest) {
    return [...readmeLicenseFiles(dir), templateFile(manifest, licenseOf(manifest))];
}

export function createPackageNotice({ dir, manifest }) {
    const files = licenseFiles(dir);
    return {
        name: manifest.name,
        version: manifest.version,
        license: licenseOf(manifest),
        files: files.length ? files : fallbackFiles(dir, manifest)
    };
}
