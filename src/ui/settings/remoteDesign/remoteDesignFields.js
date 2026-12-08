const L = localize('remote-design');

export const remoteDesignFields = [
    {
        id: 'tailscaleEnabled',
        type: 'switch',
        size: 'large',
        label: L`Publish privately with Tailscale Serve`,
        description: L`Expose the local server to your Tailscale devices over HTTPS.`
    }
];

export const tailscalePathSearchField = {
    label: L`Tailscale Path`,
    description: L`Executable path for Tailscale Serve integration`
};
