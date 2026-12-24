describe('AdventureFrame', () => {
    let AdventureFrame;

    beforeEach(async () => {
        ({ default: AdventureFrame } = await import('./AdventureFrame.js'));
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
});
