import RemoteDesignSettings from './RemoteDesignSettings.js';
import platform from '../../shared/platformAdapter.js';
import { getStartTabs } from '../components/startScreen/startTabs.js';

describe('Remote design settings', () => {
    let element;
    let status;

    beforeEach(async () => {
        status = {
            running: false,
            url: '',
            tailscaleActive: false,
            config: {
                host: '127.0.0.1',
                port: 8787,
                publicUrl: '',
                tailscaleEnabled: false,
                tailscalePath: ''
            }
        };
        spyOn(platform, 'getRemoteServerStatus').and.callFake(async () => status);
        spyOn(platform, 'updateRemoteServerConfig').and.callFake(async changes => {
            status = { ...status, config: { ...status.config, ...changes } };
            return status.config;
        });
        element = new RemoteDesignSettings();
        document.body.appendChild(element);
        await new Promise(resolve => { setTimeout(resolve); });
    });

    afterEach(() => element.remove());

    it('registers under Application settings and on the start screen', () => {
        expect(RemoteDesignSettings.parentId).toBe('cm-application-settings');
        const tab = getStartTabs().find(item => item.id === 'remote-design');
        expect(tab.tagName).toBe('cm-remote-design-settings');
    });

    it('starts the server and displays a pairing QR code', async () => {
        const pairingUrl = 'https://my-box.ts.net/pair#code=abc123';
        spyOn(platform, 'startRemoteServer').and.callFake(async () => {
            status = { ...status, running: true, url: 'https://my-box.ts.net' };
            return status;
        });
        spyOn(platform, 'createRemotePairingCode').and.resolveTo({
            code: 'abc123',
            url: pairingUrl,
            expiresAt: '2026-12-08T03:00:00.000Z'
        });

        element.querySelector('[data-click-action="start"]').click();
        await new Promise(resolve => { setTimeout(resolve); });

        const qrCode = element.querySelector('canvas.pairing-qr');
        expect(qrCode).not.toBeNull();
        expect(qrCode.dataset.value).toBe(pairingUrl);
        expect(qrCode.width).toBeGreaterThan(0);
        expect(element.querySelector('[data-click-action="stop"]').hidden).toBeFalse();
    });

    it('saves Tailscale executable path when located', async () => {
        spyOn(platform, 'openSingleFileDialog').and.resolveTo('/usr/bin/tailscale');

        element.querySelector('[data-click-action="locateTailscale"]').click();
        await new Promise(resolve => { setTimeout(resolve); });

        expect(platform.updateRemoteServerConfig).toHaveBeenCalledWith({
            tailscalePath: '/usr/bin/tailscale'
        });
        expect(element.querySelector('.tailscale-path').value).toBe('/usr/bin/tailscale');
    });
});
