import { buildCard } from '../../../../src/domain/card/cardBuilder.js';
import { useGame } from '../../../../src/shared/testing/gameFixture.js';

const AUTO_FIELDS = [
    'frame', 'nyxStyle', 'crownStyle', 'watermark', 'faceSymbol', 'cardStamp'
];

describe('MagicCard keywords', () => {
    useGame('magic');

    it('ignores keywords saved by earlier versions', () => {
        const card = new activeGame.Card({ front: {}, keywords: ['Flying'] });
        expect(card.keywords).toBeNull();
        expect(Object.keys(card)).not.toContain('keywords');
    });
});

describe('MagicCard colors', () => {
    useGame('magic');

    it('drops colors saved by earlier versions and resolves them instead', () => {
        const manaCost = activeGame.ManaScribe.ManaCost.parse('1G');
        const card = new activeGame.Card({
            front: { manaCost, colors: [{ char: 'w', name: 'white' }] }
        });
        expect(card.front.colors).toBeUndefined();
        expect(card.resolve().front.colors.map(color => color.char)).toEqual(['g']);
    });
});

describe('MagicCard mana cost order', () => {
    useGame('magic');

    async function editedFace(front, edit) {
        const editor = await buildCard(new activeGame.Card({ front }));
        try {
            await editor.front.pendingWork.settled();
            edit(editor.front);
            return await editor.front.save();
        } finally {
            editor.front.dispose();
        }
    }

    async function reopenedText(symbolOrder) {
        const template = 'magic/M15/Main';
        const saved = await editedFace({ template }, face => {
            face.manaCost = 'G2W';
            face.symbolOrder = symbolOrder;
        });
        let text;
        await editedFace({ ...saved, template }, face => { text = face.manaCost; });
        return text;
    }

    it('survives closing and reopening a card only when it is custom', async () => {
        expect(await reopenedText('custom')).toBe('G2W');
        expect(await reopenedText('standard')).toBe('2GW');
    });
});

describe('MagicCard.resolve', () => {
    useGame('magic');

    const cost = text => activeGame.ManaScribe.ManaCost.parse(text);
    const magicCard = data => new activeGame.Card(data);

    function editorFaces(editor) {
        return ['front', 'back'].map(faceKey => editor[faceKey]).filter(Boolean);
    }

    async function renderedValues(card, key) {
        const editor = await buildCard(card);
        const faces = editorFaces(editor);
        try {
            await Promise.all(faces.map(face => face.pendingWork.settled()));
            return Object.fromEntries(
                AUTO_FIELDS.map(field => [field, editor[key].resolved[field]])
            );
        } finally {
            faces.forEach(face => face.dispose());
        }
    }

    function resolvedValues(card, key) {
        const face = card.resolve()[key];
        return Object.fromEntries(AUTO_FIELDS.map(field => [field, face[field]]));
    }

    it('resolves auto options exactly as the rendered card does', async () => {
        const card = magicCard({
            front: {
                template: 'magic/M15/Main', name: 'Grove Spirit',
                superType: 'Legendary Enchantment Creature', manaCost: cost('1G'),
                rulesText: 'Devoid', rarity: 'rare', watermark: 'autodetect'
            },
            back: {
                template: 'magic/M15/Main', name: 'Night Spirit', superType: 'Creature',
                faceSymbol: 'autodetect'
            }
        });
        for (const key of ['front', 'back']) {
            const rendered = await renderedValues(card, key);
            expect(resolvedValues(card, key)).withContext(key).toEqual(rendered);
        }
        const front = card.resolve().front;
        expect(front.frame).toBe('devoid');
        expect(front.nyxStyle).toBe('standard');
        expect(front.crownStyle).toBe('nyx');
        expect(front.watermark).toBe('mana/g');
        expect(card.resolve().back.faceSymbol).toBe('back_triangle');
    });

    it('gives colorless spells the clear frame, unlike lands and artifacts', async () => {
        const faces = {
            clear: { superType: 'Creature', manaCost: cost('7') },
            standard: { superType: 'Artifact Creature', manaCost: cost('7') }
        };
        const blank = magicCard({ front: { template: 'magic/M15/Main' } });
        const land = magicCard({
            front: {
                template: 'magic/M15/Main', superType: 'Land', rulesText: '{T}: Add {C}.'
            }
        });
        expect(blank.resolve().front.frame).toBe('standard');
        expect(land.resolve().front.frame).toBe('standard');
        for (const [frame, face] of Object.entries(faces)) {
            const card = magicCard({ front: { template: 'magic/M15/Main', ...face } });
            expect(card.resolve().front.frame).withContext(frame).toBe(frame);
            const rendered = await renderedValues(card, 'front');
            expect(rendered.frame).withContext(frame).toBe(frame);
        }
    });

    it('resolves lazily, building a face model only for computed choices', () => {
        const card = magicCard({
            front: {
                template: 'magic/M15/Main', name: 'Grove Spirit', superType: 'Creature',
                manaCost: cost('1G'), watermark: 'autodetect',
                adventure: { name: 'Stomp', rulesText: 'Deal 2 damage.' }
            }
        });
        spyOn(card, 'faceModel').and.callThrough();
        const lazy = card.resolveLazily();
        expect(lazy.front.name).toBe('Grove Spirit');
        expect(lazy.front.adventure.name).toBe('Stomp');
        expect(lazy.front.subcards.map(subcard => subcard.name)).toEqual(['Stomp']);
        expect(card.faceModel).not.toHaveBeenCalled();
        expect(lazy.front.watermark).toBe(card.resolve().front.watermark);
        expect(lazy.front.watermark).toBe('mana/g');
        expect(lazy.front.border).toBe('black');
    });

    it('resolves the auto template to the template that renders the face', () => {
        const card = magicCard({
            front: { template: 'auto', superType: 'Enchantment', subType: 'Saga' }
        });
        expect(card.resolve().front.template).toBe('magic/M15/Saga');
        expect(card.front.template).toBe('auto');
    });

    it('adds commander colors and color indicators without changing project data', () => {
        const card = magicCard({
            front: {
                template: 'magic/M15/Main', superType: 'Creature', manaCost: cost('W/U'),
                rulesText: 'Extort (Pay {W/B}.)\n{R}: Draw a card.',
                colorOverride: ['g']
            }
        });
        const front = card.resolve().front;
        expect(front.commanderColors.sort()).toEqual(['g', 'r', 'u', 'w']);
        expect(front.hasColorIndicator).toBeTrue();
        expect(card.front.commanderColors).toBeUndefined();
        expect(front.manaCost).toBe(card.front.manaCost);
        expect(front.border).toBe('black');
        const frameOnly = magicCard({
            front: { template: 'magic/M15/Main', colorOverride: ['a'] }
        });
        expect(frameOnly.resolve().front.hasColorIndicator).toBeFalse();
    });

    it('adds lowercase keywords, produced mana and french vanilla status', () => {
        const card = magicCard({
            front: {
                template: 'magic/M15/Main', superType: 'Creature', subType: 'Bird',
                rulesText: 'Flying\nVigilance'
            }
        });
        card.updateKeywords(activeProject);
        const resolved = card.resolve();
        expect(resolved.keywords).toEqual(['flying', 'vigilance']);
        expect(resolved.isFrenchVanilla).toBeTrue();
        const land = magicCard({
            front: {
                template: 'magic/M15/Main', superType: 'Land',
                rulesText: '{T}: Add {G}.\nLandfall — Draw a card.'
            }
        });
        expect(land.resolve().producedMana).toEqual(['G']);
        expect(land.resolve().isFrenchVanilla).toBeFalse();
    });

    it('produces custom colored mana and includes it in any color', () => {
        activeGame.ManaScribe.symbolRegistry.addColor({ id: 'O', name: 'Orange' });
        try {
            const land = rulesText => magicCard({
                front: { template: 'magic/M15/Main', superType: 'Land', rulesText }
            }).resolve().producedMana;
            expect(land('{T}: Add {O} or {C}.')).toEqual(['O', 'C']);
            expect(land('{T}: Add one mana of any color.'))
                .toEqual([...'WUBRGO']);
        } finally {
            activeGame.ManaScribe.symbolRegistry.remove('O');
        }
    });
});
