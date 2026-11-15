#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { commands, findCommand } from './cli/commands.js';
import { defaultDataPath } from './serverPaths.js';

const options = {
    'data-dir': { type: 'string' },
    host: { type: 'string' },
    port: { type: 'string' },
    name: { type: 'string' },
    help: { type: 'boolean', short: 'h' }
};

function printHelp() {
    console.log('Usage: card-magician-server <command> [options]'
        + ' [--data-dir <folder>]\n');
    for (const Command of commands) {
        const usage = `${Command.command} ${Command.usage}`.padEnd(46);
        console.log(`  ${usage}${Command.summary}`);
    }
}

async function main() {
    const { values, positionals } = parseArgs({ options, allowPositionals: true });
    const [name, ...rest] = positionals;
    const Command = findCommand(name);
    if (!Command || values.help) return printHelp();
    const dataPath = values['data-dir'] || defaultDataPath();
    await new Command({ dataPath, options: values, positionals: rest }).run();
}

main().catch(error => {
    console.error(error.message);
    process.exit(1);
});
