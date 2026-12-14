export default class CustomUrlHost {
    static id = 'custom-url';

    static matches(hostConfig) {
        return hostConfig?.type === 'custom-url';
    }

    constructor(hostConfig) {
        this.config = hostConfig;
    }

    async publish() {
        return {
            siteUrl: this.config.baseUrl || '',
            uploadedCount: 0,
            totalFiles: 0
        };
    }
}
