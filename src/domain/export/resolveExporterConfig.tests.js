import { resolveExporterConfig } from './resolveExporterConfig.js';
import { resolvePublicUrls } from '../publishing/publicUrls.js';

describe('resolvePublicUrls', () => {
    it('resolves Netlify dist, images, tts, and web URLs', () => {
        const urls = resolvePublicUrls({
            assetHost: { type: 'netlify', siteName: 'my-pale-age' }
        }, { setCode: 'TPA' });
        expect(urls).toEqual({
            dist: 'https://my-pale-age.netlify.app',
            images: 'https://my-pale-age.netlify.app/images',
            tts: 'https://my-pale-age.netlify.app/tts',
            web: 'https://my-pale-age.netlify.app/web'
        });
    });

    it('resolves Cloudflare Pages URLs', () => {
        const urls = resolvePublicUrls({
            assetHost: { type: 'cloudflare-pages', projectName: 'tpa-cards' }
        }, { setCode: 'TPA' });
        expect(urls.dist).toBe('https://tpa-cards.pages.dev');
        expect(urls.images).toBe('https://tpa-cards.pages.dev/images');
    });

    it('resolves GitHub Pages user site and project site URLs', () => {
        const projectSite = resolvePublicUrls({
            assetHost: {
                type: 'github-pages',
                owner: 'mator',
                repo: 'mtg-tpa',
                subpath: 'dist'
            }
        });
        expect(projectSite.dist).toBe('https://mator.github.io/mtg-tpa/dist');

        const userSite = resolvePublicUrls({
            assetHost: {
                type: 'github-pages',
                owner: 'mator',
                repo: 'mator.github.io',
                subpath: 'sets/TPA'
            }
        });
        expect(userSite.dist).toBe('https://mator.github.io/sets/TPA');
    });
});

describe('resolveExporterConfig', () => {
    const MockExporter = {
        options: [
            { id: 'basePath', urlRole: 'images' },
            { id: 'ttsBasePath', urlRole: 'tts' },
            { id: 'quality' }
        ]
    };

    const project = {
        setCode: 'TPA',
        publishing: {
            assetHost: { type: 'netlify', siteName: 'tpa-set' }
        }
    };

    it('fills exporter URL fields from publishing configuration', () => {
        const resolved = resolveExporterConfig(MockExporter, { quality: '0.9' }, project);
        expect(resolved.basePath).toBe('https://tpa-set.netlify.app/images');
        expect(resolved.ttsBasePath).toBe('https://tpa-set.netlify.app/tts');
        expect(resolved.imageBaseUrl).toBe('https://tpa-set.netlify.app/images');
        expect(resolved.quality).toBe('0.9');
    });

    it('preserves explicit manual overrides', () => {
        const resolved = resolveExporterConfig(MockExporter, {
            basePath: 'https://cdn.example.com/custom-images',
            __customUrls: { basePath: true }
        }, project);
        expect(resolved.basePath).toBe('https://cdn.example.com/custom-images');
        expect(resolved.ttsBasePath).toBe('https://tpa-set.netlify.app/tts');
    });

    it('leaves config untouched when no publishing host is configured', () => {
        const resolved = resolveExporterConfig(
            MockExporter,
            { basePath: 'https://manual.test' },
            {}
        );
        expect(resolved.basePath).toBe('https://manual.test');
    });
});
