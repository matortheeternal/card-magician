import { READ, REMOVE, WRITE } from '../access/PathPolicy.js';

function fileOperation(pathAccess, run) {
    return { pathAccess, run };
}

function operation(run) {
    return { pathAccess: [], run };
}

export const allowedOperations = {
    readDirectory: fileOperation([READ], (context, filename, options) => {
        const recursive = options?.recursive === true;
        return context.files.readDirectory(filename, { recursive });
    }),
    readFile: fileOperation([READ], (context, filename) => {
        return context.files.readFile(filename);
    }),
    writeFile: fileOperation([WRITE], (context, filename, data) => {
        return context.files.writeFile(filename, data);
    }),
    readBinaryFile: fileOperation([READ], (context, filename) => {
        return context.files.readBinaryFile(filename);
    }),
    writeBinaryFile: fileOperation([WRITE], (context, filename, data) => {
        return context.files.writeBinaryFile(filename, data);
    }),
    getStats: fileOperation([READ], (context, filename) => {
        return context.files.getStats(filename);
    }),
    getDiskUsage: fileOperation([READ], (context, filename) => {
        return context.files.getDiskUsage(filename);
    }),
    checkFileExists: fileOperation([READ], (context, filename) => {
        return context.files.checkFileExists(filename);
    }),
    checkFolderExists: fileOperation([READ], (context, filename) => {
        return context.files.checkFolderExists(filename);
    }),
    moveFile: fileOperation([REMOVE, WRITE], (context, source, destination) => {
        return context.files.moveFile(source, destination);
    }),
    copyFile: fileOperation([READ, WRITE], (context, source, destination) => {
        return context.files.copyFile(source, destination);
    }),
    createDirectory: fileOperation([WRITE], (context, filename) => {
        return context.files.createDirectory(filename);
    }),
    rmrf: fileOperation([REMOVE], (context, filename) => context.files.rmrf(filename)),

    getAbsolutePath: operation((context, filename) => {
        return context.files.getAbsolutePath(filename);
    }),
    getJoinedPath: operation((context, ...parts) => {
        return context.files.getJoinedPath(...parts);
    }),
    getPathParts: operation((context, filename) => context.files.getPathParts(filename)),
    listProjects: operation(context => context.projects.list()),
    createProjectPath: operation((context, name) => context.projects.createPath(name)),

    getStoredData: operation((context, key) => context.storage.get(key)),
    storeData: operation((context, key, value) => context.storage.set(key, value)),
    debugLog: operation((context, line) => context.appendClientLog(line)),

    getMounts: operation(context => context.mounts.list()),
    mount: operation(async (context, url, target) => {
        context.mounts.mount(url, await context.authorize(target, READ));
    }),
    unmount: operation((context, url) => context.mounts.unmount(url)),

    watchFile: operation(async (context, id, filename) => {
        const target = await context.authorize(filename, READ);
        await context.channel.watches.watch(id, target);
    }),
    unwatchFile: operation((context, id) => context.channel.watches.unwatch(id))
};
