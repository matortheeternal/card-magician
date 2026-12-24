import CardStamps from './CardStamps.js';

describe('Card stamps', () => {
    const manager = { collection: [] };
    const stamps = new CardStamps(manager);

    function defaultStamp(project, ...rarities) {
        return rarities.map(rarity => stamps.defaultStampId(project, rarity));
    }

    afterEach(() => {
        manager.collection = [];
    });

    it('holostamps only rares by default', () => {
        expect(defaultStamp({}, 'common', 'uncommon')).toEqual([null, null]);
        expect(defaultStamp({}, 'rare', 'mythic', 'special'))
            .toEqual(Array(3).fill('standard-rabbit'));
    });

    it('applies the project stamp behavior and default stamp', () => {
        const project = { stampBehavior: 'raresHoloOthersFlat', defaultStamp: 'heart' };
        expect(defaultStamp(project, 'common', 'mythic'))
            .toEqual(['flat/heart', 'heart']);
        expect(defaultStamp({ stampBehavior: 'allFlat' }, 'rare'))
            .toEqual(['flat/standard']);
        expect(defaultStamp({ stampBehavior: 'none' }, 'rare')).toEqual([null]);
    });

    it('uses a design for holostamps and its canon stamp for flatstamps', () => {
        const project = {
            stampBehavior: 'raresHoloOthersFlat', defaultStamp: 'universes-beyond-rabbit'
        };
        expect(defaultStamp(project, 'common', 'rare'))
            .toEqual(['flat/universes-beyond', 'universes-beyond-rabbit']);
    });

    it('groups a stamp with its designs in menus', () => {
        const toOption = ({ id, name }) => ({ id, name });
        const [standard, , acorn] = stamps.builtInKinds
            .map(kind => stamps.menuOption(kind, toOption));
        expect(standard.name).toBe('Standard');
        expect(standard.items.map(({ id, name }) => [id, name])).toEqual([
            ['standard-rabbit', 'Rabbit'],
            ['standard', 'Canon'],
            ['standard-top-hat', 'Top Hat'],
            ['standard-cm', 'CM']
        ]);
        expect(acorn).toEqual({ id: 'acorn', name: 'Acorn' });
    });

    function redImageUrl() {
        const canvas = document.createElement('canvas');
        canvas.width = 20;
        canvas.height = 10;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'red';
        ctx.fillRect(0, 0, 20, 10);
        return canvas.toDataURL();
    }

    async function decoded(url) {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
    }

    async function pixelAt(url, x, y) {
        const image = await decoded(url);
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0);
        return [...ctx.getImageData(x, y, 1, 1).data];
    }

    it('offers rendered custom stamps alongside the built-in stamps', async () => {
        manager.collection = [{
            id: 'custom_owl', name: 'Owl', backing: 'triangle', mask: 'none',
            image: { imageUrl: redImageUrl() }
        }, {
            id: 'custom_blank', name: 'Blank', backing: 'round', mask: 'oval'
        }];
        await stamps.refresh();
        const owl = stamps.findKind('custom_owl');
        expect(owl.backing).toBe('triangle');
        expect((await decoded(owl.imageUrls.holo)).height).toBe(106);
        expect(await pixelAt(owl.imageUrls.holo, 86, 50)).toEqual([255, 0, 0, 255]);
        expect(await pixelAt(owl.imageUrls.flat, 86, 50)).toEqual([95, 96, 96, 255]);
        expect(stamps.findKind('custom_blank')).toBeUndefined();
        expect(defaultStamp({ defaultStamp: 'custom_owl' }, 'rare'))
            .toEqual(['custom_owl']);
    });

    it('falls back to the rabbit stamp when the default stamp is missing', () => {
        expect(defaultStamp({ defaultStamp: 'custom_deleted' }, 'rare'))
            .toEqual(['standard-rabbit']);
    });
});
