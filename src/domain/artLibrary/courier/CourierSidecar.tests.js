import CourierSidecar from './CourierSidecar.js';

function sidecarText(fields) {
    return JSON.stringify({ format: 'art-courier', version: 1, ...fields });
}

describe('Art Courier sidecar', () => {
    it('reads non-empty credits as library metadata', () => {
        const sidecar = CourierSidecar.parse(sidecarText({
            title: ' Ember Drake ', artist: 'Jane Doe', artistUrl: 'https://a.example',
            platform: '', sourceUrl: 'https://example.com/artwork/1', imageUrl: 'x'
        }));
        expect(sidecar.credits).toEqual({
            title: 'Ember Drake',
            artist: 'Jane Doe',
            sourceUrl: 'https://example.com/artwork/1'
        });
    });

    it('rejects other JSON, newer versions, and malformed text', () => {
        expect(CourierSidecar.parse('{"title":"Ember"}')).toBeNull();
        expect(CourierSidecar.parse(sidecarText({ version: 2 }))).toBeNull();
        expect(CourierSidecar.parse('{not json')).toBeNull();
    });

    it('pairs sidecar names with their image names', () => {
        expect(CourierSidecar.isSidecarName('ember.jpg.JSON')).toBeTrue();
        const imageName = CourierSidecar.imageNameOf('ember (1).jpg.json');
        expect(imageName).toBe('ember (1).jpg');
        const sidecarPath = CourierSidecar.sidecarPathOf('/art/ember.jpg');
        expect(sidecarPath).toBe('/art/ember.jpg.json');
    });
});
