import JsonFile from '../storage/JsonFile.js';
import { createPairingCode, hashSecret, normalizePairingCode } from './secrets.js';

const INVITATION_LIFETIME = 10 * 60 * 1000;

function isCurrent(invitation) {
    return invitation.expiresAt > Date.now();
}

export default class PairingInvitations {
    constructor(filename) {
        this.file = new JsonFile(filename, []);
    }

    async create() {
        const code = createPairingCode();
        const invitation = {
            hash: hashSecret(normalizePairingCode(code)),
            expiresAt: Date.now() + INVITATION_LIFETIME
        };
        await this.file.update(invitations => {
            return [...invitations.filter(isCurrent), invitation];
        });
        return { code, expiresAt: invitation.expiresAt };
    }

    async consume(code) {
        const hash = hashSecret(normalizePairingCode(code));
        let accepted = false;
        await this.file.update(invitations => {
            accepted = invitations.some(entry => entry.hash === hash && isCurrent(entry));
            return invitations.filter(entry => entry.hash !== hash && isCurrent(entry));
        });
        return accepted;
    }
}
