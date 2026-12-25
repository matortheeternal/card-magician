describe('AdventureFrame', () => {
    let AdventureFrame;
    let AdventureFlatFrame;
    let AdventurePreparedFrame;

    beforeEach(async () => {
        ({ default: AdventureFrame } = await import('./AdventureFrame.js'));
        ({ default: AdventureFlatFrame } = await import('./AdventureFlatFrame.js'));
        ({ default: AdventurePreparedFrame }
            = await import('./AdventurePreparedFrame.js'));
    });

    it('draws a black type bar on side blend art', () => {
        const frame = new AdventureFrame({ artSize: 'puma' }, {});
        expect(frame.showPumaTypeBar).toBeTrue();
        expect(frame.artDimensions.width).toBe(375);
    });

    it('falls back to standard art for sizes adventures do not have', () => {
        for (const artSize of ['frameless', 'spacecraft', 'mutate', 'pumaMutate']) {
            const frame = new AdventureFrame({ artSize }, {});
            expect(frame.artSize).toBe('standard');
            expect(frame.showPumaTypeBar).toBeFalse();
        }
    });

    it('draws the edges of the book over its pages', () => {
        const resolvers = new AdventureFrame({}, {}).mixins
            .map(mixin => mixin.resolve);
        expect(resolvers.slice(-2)).toEqual(['resolveBookPages', 'resolveBookEdges']);
    });

    it('keeps flat and omen pages apart from the book', () => {
        const matches = pageStyle => AdventureFlatFrame.matches({ pageStyle });
        expect(['name_flat', 'name_and_type_omen'].every(matches)).toBeTrue();
        expect(['name', 'blank', undefined].some(matches)).toBeFalse();
    });

    it('keeps the pages of prepared cards apart from the book', () => {
        expect(AdventurePreparedFrame.matches({ pageLayout: 'prepared' })).toBeTrue();
        expect(AdventurePreparedFrame.matches({ pageStyle: 'prepared' })).toBeTrue();
        expect(AdventurePreparedFrame.matches({ pageLayout: 'omen' })).toBeFalse();
    });
});
