import Command from '../Command.js';
import ServerApp from '../../ServerApp.js';
import HttpServer from '../../http/HttpServer.js';
import { getBaseUrl } from '../pairingUrl.js';
import { printInvitation } from './PairCommand.js';

function readOverrides(options) {
    const overrides = {};
    if (options.host) overrides.host = options.host;
    if (options.port) overrides.port = Number(options.port);
    return overrides;
}

export default class StartCommand extends Command {
    static command = 'start';
    static usage = '[--host <address>] [--port <number>]';
    static summary = 'Run the server in the foreground';

    async run() {
        const app = await ServerApp.create(this.dataPath, readOverrides(this.options));
        const { config } = app;
        const server = new HttpServer(app);
        await server.listen(config.port, config.host);
        const url = getBaseUrl(config);
        app.log.info(`Card Magician Server ${app.version} listening at ${url}`);
        app.log.info(`Data folder: ${this.dataPath}`);
        this.warnAboutSetup(app);
        if (!(await app.devices.list()).length) await printInvitation(this.paths, config);
        this.handleSignals(app, server);
    }

    warnAboutSetup(app) {
        if (!app.config.roots.length)
            app.log.info('No project folders are shared yet. Use: share <folder>');
    }

    handleSignals(app, server) {
        const stop = async () => {
            app.log.info('Stopping');
            app.sessions.closeAll();
            await server.close();
            process.exit(0);
        };
        process.once('SIGINT', stop);
        process.once('SIGTERM', stop);
    }
}
