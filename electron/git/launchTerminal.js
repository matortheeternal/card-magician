import { spawn } from 'node:child_process';
import path from 'node:path';

function spawnDetached(command, args, cwd) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            cwd,
            shell: false,
            detached: true,
            stdio: 'ignore'
        });
        child.once('error', reject);
        child.once('spawn', () => {
            child.unref();
            resolve();
        });
    });
}

function linuxCandidates() {
    const list = [];
    if (process.env.TERMINAL) list.push([process.env.TERMINAL, []]);
    list.push(
        ['konsole', ['--workdir']],
        ['gnome-terminal', ['--working-directory']],
        ['xfce4-terminal', ['--working-directory']],
        ['x-terminal-emulator', []],
        ['xterm', []]
    );
    return list;
}

async function launchLinuxDefault(dirPath) {
    let lastError = null;
    for (const [cmd, flags] of linuxCandidates()) {
        const args = flags.length ? [...flags, dirPath] : [];
        try {
            await spawnDetached(cmd, args, dirPath);
            return;
        } catch (error) {
            lastError = error;
        }
    }
    throw lastError || new Error('No terminal emulator was found.');
}

async function launchWindowsDefault(dirPath) {
    try {
        await spawnDetached('wt.exe', ['-d', dirPath], dirPath);
        return;
    } catch {
        await spawnDetached('cmd.exe', ['/c', 'start', 'cmd.exe'], dirPath);
    }
}

export async function launchTerminal(dirPath, customExecutable = '') {
    const trimmed = String(customExecutable ?? '').trim();
    if (trimmed) {
        if (!path.isAbsolute(trimmed))
            throw new TypeError('Choose an absolute path to the terminal executable.');
        await spawnDetached(trimmed, [], dirPath);
        return;
    }
    if (process.platform === 'darwin') {
        await spawnDetached('open', ['-a', 'Terminal', dirPath], dirPath);
        return;
    }
    if (process.platform === 'win32') {
        await launchWindowsDefault(dirPath);
        return;
    }
    await launchLinuxDefault(dirPath);
}
