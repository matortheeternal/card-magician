import {
    applyCardDefaultSnapshot, snapshotCardDefaults
} from './cardDefaultSnapshot.js';
import { initializeProjectOptionDefaults } from './projectOptionDefaults.js';
import { useGame } from '../../shared/testing/gameFixture.js';

describe('Card default snapshots', () => {
    useGame('magic');

    let previousProject;

    beforeEach(() => {
        previousProject = window.activeProject;
        window.activeProject = new activeGame.Project();
    });

    afterEach(() => {
        window.activeProject = previousProject;
    });

    it('snapshots footer defaults without overwriting card overrides', () => {
        Object.assign(activeProject, {
            illustrator: 'Jane Doe',
            designer: 'Design Team',
            setCode: 'ABC',
            language: 'JP',
            footnote: 'Playtest',
            legalText: 'Custom Legal'
        });
        const card = new activeGame.Card({
            front: {
                template: 'magic/M15/Main',
                name: 'Forest',
                illustrator: '',
                designer: 'Custom Designer',
                setCode: '',
                language: '',
                footnote: '',
                legalText: '',
                collectorNumber: '',
                autoCollectorNumber: '001/100'
            }
        });

        const snapshot = snapshotCardDefaults(card, activeProject);
        applyCardDefaultSnapshot(card, snapshot);

        expect(card.front.illustrator).toBe('Jane Doe');
        expect(card.front.designer).toBe('Custom Designer');
        expect(card.front.setCode).toBe('ABC');
        expect(card.front.language).toBe('JP');
        expect(card.front.footnote).toBe('Playtest');
        expect(card.front.legalText).toBe('Custom Legal');
        expect(card.front.collectorNumber).toBe('');
    });

    it('snapshots project-dependent auto options and auto template', () => {
        Object.assign(activeProject, {
            defaultBorderColor: 'white',
            defaultStamp: 'acorn',
            stampBehavior: 'raresHolo',
            preferredTemplateFamily: 'Classic'
        });
        const rare = new activeGame.Card({
            front: {
                template: 'auto',
                superType: 'Legendary Creature',
                rarity: 'rare',
                borderColor: 'auto',
                cardStamp: 'autodetect',
                frame: 'auto',
                crownStyle: 'auto'
            },
            back: {
                template: 'magic/M15/Main',
                rarity: 'common',
                borderColor: 'silver',
                cardStamp: 'autodetect'
            }
        });

        const snapshot = snapshotCardDefaults(rare, activeProject);
        applyCardDefaultSnapshot(rare, snapshot);

        expect(rare.front.template).toBe('magic/Classic/Main');
        expect(rare.front.borderColor).toBe('white');
        expect(rare.front.frame).toBe('auto');
        expect(rare.front.crownStyle).toBe('auto');

        expect(rare.back.template).toBe('magic/M15/Main');
        expect(rare.back.borderColor).toBe('silver');
        expect(rare.back.cardStamp).toBe('none');

        const m15Rare = new activeGame.Card({
            front: {
                template: 'magic/M15/Main',
                rarity: 'rare',
                borderColor: 'auto',
                cardStamp: 'autodetect'
            }
        });
        applyCardDefaultSnapshot(m15Rare, snapshotCardDefaults(m15Rare, activeProject));
        expect(m15Rare.front.cardStamp).toBe('acorn');
        expect(m15Rare.front.borderColor).toBe('white');
    });

    it('snapshots missing template and subcard options against target project defaults',
       async () => {
           const card = new activeGame.Card({
               front: {
                   template: 'magic/M15/Split',
                   top: { name: 'Fire' },
                   bottom: { name: 'Ice' }
               }
           });

           const snapshot = snapshotCardDefaults(card, activeProject);
           applyCardDefaultSnapshot(card, snapshot);

           const targetProject = {
               cardOptionDefaults: { symbolOrder: 'custom', borderColor: 'gold' }
           };
           await initializeProjectOptionDefaults(card, targetProject);

           expect(card.front.borderColor).toBe('black');
           expect(card.front.top.symbolOrder).toBe('standard');
           expect(card.front.bottom.symbolOrder).toBe('standard');
       });
});
