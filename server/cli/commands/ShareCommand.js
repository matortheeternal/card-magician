import fs from 'node:fs/promises';
import path from 'node:path';
import Command from '../Command.js';

export default class ShareCommand extends Command {
    static command = 'share';
    static usage = '<folder> [--name <label>]';
    static summary = 'Share a project folder with paired devices';

    async run() {
        const [folder] = this.positionals;
        if (!folder) throw new Error('Usage: share <folder> [--name <label>]');
        const target = path.resolve(folder);
        if (!(await fs.stat(target)).isDirectory())
            throw new Error(`${target} is not a folder.`);
        const name = this.options.name || path.basename(target);
        await this.config.update(stored => {
            const roots = (stored.roots ?? []).filter(root => root.path !== target);
            return { ...stored, roots: [...roots, { name, path: target }] };
        });
        console.log(`Shared ${target} as "${name}". Restart the server to apply.`);
    }
}
