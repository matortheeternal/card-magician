import WebArtifact from './WebArtifact.js';

function createCard(baseName, name) {
    return {
        baseName,
        resolve: () => ({
            baseName,
            front: { name }
        })
    };
}

function createProject(overrides = {}) {
    return {
        game: 'magic',
        title: 'Test Set',
        author: 'Designer',
        description: 'A set for web export.',
        setCode: 'TST',
        language: 'EN',
        legalText: 'TM & © Test',
        illustrator: 'Default Artist',
        designer: 'Default Designer',
        footnote: 'Preview',
        symbol: '<svg></svg>',
        version: 2,
        export: {
            CardImagesExporter: { imageType: 'webp' },
            WebExporter: { baseUrl: 'https://example.com' }
        },
        exportInfo: {
            'card-1': {
                imageExports: {
                    front: { filePath: 'images/card-1.webp', hash: 'abcdef123456' }
                }
            }
        },
        backImage: { imageUrl: '/project/back.png', width: 100, height: 140 },
        collectorNumberFormat: 'four',
        rarityOrder: 'after',
        defaultStamp: 'standard',
        stampBehavior: 'raresHolo',
        commonReminderPolicy: 'first',
        rareReminderPolicy: 'never',
        defaultBorderColor: 'black',
        cardTextColor: 'grey',
        preferredTemplateFamily: 'M15',
        cardOptionDefaults: { frame: 'standard' },
        templateOptionDefaults: { 'magic/M15/Standard': { frame: 'nyx' } },
        inspectionOverrides: { 'missing-art': { disabled: true } },
        pack: [{ label: 'Commons', count: 10, pool: [] }],
        customKeywords: [{ name: 'Grind', reminder: '' }],
        customKeywordActions: [{ name: 'archive', reminder: '' }],
        customAbilityWords: [{ name: 'Trailblaze' }],
        customBatchTerms: [{ name: 'outlaw' }],
        customTokens: [{ name: 'Ichor', reminder: '' }],
        cards: [createCard('card-1', 'Test Card')],
        ...overrides
    };
}

describe('WebArtifact', () => {
    it('exports web-relevant set metadata alongside cards and baseUrl', async () => {
        const project = createProject();
        const artifact = new WebArtifact({ baseUrl: 'https://example.com/set' }, project);
        const exported = JSON.parse(await artifact.toBuffer());

        expect(exported).toEqual({
            game: 'magic',
            title: 'Test Set',
            author: 'Designer',
            description: 'A set for web export.',
            setCode: 'TST',
            language: 'EN',
            legalText: 'TM & © Test',
            illustrator: 'Default Artist',
            designer: 'Default Designer',
            footnote: 'Preview',
            symbol: '<svg></svg>',
            baseUrl: 'https://example.com/set',
            cards: [{
                baseName: 'card-1',
                front: { name: 'Test Card' },
                imageExports: { front: 'images/card-1.webp?h=abcdef12' }
            }]
        });
    });

    it('excludes exporter config and editor-only set values', async () => {
        const project = createProject({ customUnknownEditorFlag: true });
        const artifact = new WebArtifact({ baseUrl: '' }, project);
        const exported = JSON.parse(await artifact.toBuffer());

        const excludedKeys = [
            'export',
            'exportInfo',
            'backImage',
            'version',
            'collectorNumberFormat',
            'rarityOrder',
            'defaultStamp',
            'stampBehavior',
            'commonReminderPolicy',
            'rareReminderPolicy',
            'defaultBorderColor',
            'cardTextColor',
            'preferredTemplateFamily',
            'cardOptionDefaults',
            'templateOptionDefaults',
            'inspectionOverrides',
            'pack',
            'customKeywords',
            'customKeywordActions',
            'customAbilityWords',
            'customBatchTerms',
            'customTokens',
            'customUnknownEditorFlag'
        ];
        for (const key of excludedKeys)
            expect(Object.hasOwn(exported, key)).withContext(key).toBeFalse();
    });

    it('omits undefined set metadata properties', () => {
        const project = {
            game: 'magic',
            title: 'Minimal Set',
            export: { WebExporter: {} },
            exportInfo: {},
            cards: []
        };
        const artifact = new WebArtifact({ baseUrl: '' }, project);

        expect(Object.keys(artifact.set).sort()).toEqual([
            'baseUrl',
            'cards',
            'game',
            'title'
        ]);
    });
});
