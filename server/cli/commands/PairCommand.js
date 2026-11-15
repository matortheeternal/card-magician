import Command from '../Command.js';
import PairingInvitations from '../../auth/PairingInvitations.js';
import { getPairingUrl } from '../pairingUrl.js';

export async function printInvitation(paths, config) {
    const { code, expiresAt } = await new PairingInvitations(paths.invitations).create();
    const minutes = Math.round((expiresAt - Date.now()) / 60000);
    console.log(`Pairing code: ${code} (single use, expires in ${minutes} minutes)`);
    console.log(`Open on the device to pair: ${getPairingUrl(config, code)}`);
}

export default class PairCommand extends Command {
    static command = 'pair';
    static summary = 'Create a one-time code for pairing a browser or phone';

    async run() {
        await printInvitation(this.paths, await this.config.load());
    }
}
