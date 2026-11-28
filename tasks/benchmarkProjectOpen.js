import fs from 'node:fs/promises';
import path from 'node:path';
import { launch, waitFor, withTestProfile } from '../electron/tests/TestApplication.js';

const fixtureDir = new URL('../resources/tests/fixtures/', import.meta.url);
const fixture = name => fs.readFile(new URL(name, fixtureDir));
const blank = await fixture('blank.yml');
const art = await fixture('art.jpg');

async function createProject(folder, count) {
    const cards = path.join(folder, 'cards');
    await fs.mkdir(cards);
    const project = path.join(folder, 'Benchmark.cmproj');
    await fs.writeFile(project, 'game: magic\nversion: 1\n');
    const template = blank.toString()
        .replace('width: 0', 'width: 626')
        .replace('height: 0', 'height: 457')
        .replace('cropWidth: 0', 'cropWidth: 626')
        .replace('cropHeight: 0', 'cropHeight: 457');

    for (let start = 1; start <= count; start += 64) {
        const writes = [];
        for (let index = start; index < Math.min(start + 64, count + 1); index++) {
            const name = 'Benchmark ' + String(index).padStart(6, '0');
            const stem = path.join(cards, name);
            const yaml = template.replace('name: ""', 'name: ' + name)
                .replace('sequence: 1', 'sequence: ' + index);
            writes.push(fs.writeFile(stem + '.yml', yaml));
            writes.push(fs.writeFile(stem + '.jpg', art));
        }
        await Promise.all(writes);
    }
    return project;
}

async function openProject(browser, file) {
    const { document } = browser;
    const begin = performance.now();
    await browser.actions.get('open-project')(file);

    const list = document.querySelector('cm-card-list');
    await list.flushSelection();
    await Promise.all(Array.from(document.querySelectorAll('cm-card-face'), face => {
        return face.rendered();
    }));
    const nextFrame = () => new Promise(resolve => {
        browser.requestAnimationFrame(resolve);
    });
    await nextFrame();
    await nextFrame();
    const ms = performance.now() - begin;

    return {
        ms,
        cards: browser.activeProject.cards.length,
        rows: list.listView.tbody.rows.length,
        withArt: browser.activeProject.cards.filter(card => {
            return Boolean(card.front.artImage?.imageUrl);
        }).length
    };
}

async function measure(driver, project) {
    const source = `(${openProject})(globalThis, ${JSON.stringify(project)})`;
    await driver.send('Runtime.evaluate', {
        expression: `void ${source}
            .then(result => { window.benchmarkOpenResult = { result }; })
            .catch(error => { window.benchmarkOpenResult = { error: error.stack }; })`
    }, driver.session);
    const reply = await waitFor(
        () => driver.evaluate('window.benchmarkOpenResult'), 'project open', 240000
    );
    if (reply.error) throw new Error(reply.error);
    return reply.result;
}

async function run(folder, count) {
    const project = await createProject(folder, count);
    const profile = path.join(folder, 'profile');
    const app = await launch({ profile, url: '/', id: 'cardmagician.test' });
    try {
        const { driver } = app;
        const startScreen = 'window.actions?.has("start-new-project")'
            + ' && !!document.querySelector("cm-start-screen")';
        await waitFor(() => driver.evaluate(startScreen), 'start screen');
        const empty = JSON.stringify(path.join(folder, 'empty', 'Empty.cmproj'));
        await driver.evaluate('actions.get("start-new-project")("magic", ' + empty + ')');
        const workspace = '!!document.querySelector("cm-card-list")';
        await waitFor(() => driver.evaluate(workspace), 'empty workspace');
        const result = await measure(driver, project);
        const countsMatch = [result.cards, result.withArt, result.rows]
            .every(actual => actual === count);
        if (!countsMatch) throw new Error('Unexpected counts: ' + JSON.stringify(result));
        console.log(`${count} cards with art: ${(result.ms / 1000).toFixed(2)} s`);
    } finally {
        await app.cleanup();
    }
}

const counts = process.argv.slice(2).map(Number);
if (!counts.length) counts.push(8000);
for (const count of counts) {
    if (!Number.isSafeInteger(count) || count < 1)
        throw new Error('Card counts must be positive integers.');
    console.log(`Generating ${count} cards with separate JPEG files...`);
    await withTestProfile('benchmark', folder => run(folder, count));
}
