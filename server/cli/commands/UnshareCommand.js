import path from 'node:path';
import Command from '../Command.js';

export default class UnshareCommand extends Command {
    static command = 'unshare';
    static usage = '<folder>';
    static summary = 'Stop sharing a project folder';

    async run() {
        const [folder] = this.positionals;
        if (!folder) throw new Error('Usage: unshare <folder>');
        const target = path.resolve(folder);
        await this.config.update(stored => {
            const roots = (stored.roots ?? []).filter(root => root.path !== target);
            return { ...stored, roots };
        });
        console.log(`Stopped sharing ${target}. Restart the server to apply.`);
    }
}
