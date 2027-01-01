import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mtgrrExecutable } from './mtgrrExecutable.js';

const execFileAsync = promisify(execFile);

function mtgrrError(error) {
    const detail = (error.stderr || error.message || '').trim();
    return new Error(detail || 'mtgrr failed', { cause: error });
}

export async function runMtgrr(executable, args, run = execFileAsync) {
    try {
        const { stdout } = await run(mtgrrExecutable(executable), args, { shell: false });
        return stdout.trim();
    } catch (error) {
        throw mtgrrError(error);
    }
}
