import { buildCard } from './cardBuilder.js';
import { useGame } from '../../shared/testing/gameFixture.js';
import '../../ui/components/cardFace/CardFace.js';

const sagaCreature = {
    template: 'magic/M15/SagaCreature',
    superType: 'Enchantment Creature', subType: 'Saga Wizard',
    rulesText: 'I — Draw a card.\nII — Scry 2.\nIII — Discard a card.',
    flavorText: 'The tale outlives the teller.'
};

async function renderFace(face) {
    const { front } = await buildCard({ front: face });
    const element = document.createElement('cm-card-face');
    element.style.width = '375px';
    element.face = front;
    document.body.append(element);
    await element.rendered();
    return { front, element };
}

function sagaRegion(root, render) {
    const selector = render
        ? `[module="SagaText"][render="${render}"] auto-fit-text`
        : '[module="SagaText"]:not([render]) auto-fit-text';
    return root.querySelector(selector);
}

function chopMargins(region) {
    const style = getComputedStyle(region);
    return [style.marginTop, style.marginBottom];
}

describe('M15 Saga Creature face', () => {
    useGame('magic');
    let rendered;

    afterEach(() => {
        rendered.element.remove();
        rendered.front.dispose();
    });

    it('renders flavor text in italics in the post text box', async () => {
        rendered = await renderFace(sagaCreature);
        const root = rendered.front.dom.root;
        const postText = sagaRegion(root, 'renderPostText');
        const flavor = postText.querySelector('.flavor-text');
        expect(flavor.textContent).toContain('The tale outlives the teller.');
        const paragraph = flavor.querySelector('p, q');
        expect(getComputedStyle(paragraph).fontFamily).toContain('MPlantin-Italic');
        expect(sagaRegion(root).textContent).not.toContain('The tale outlives');
    });

    it('renders post text instead of flavor text when it is provided', async () => {
        rendered = await renderFace({ ...sagaCreature, postText: 'Ward {2}' });
        const postText = sagaRegion(rendered.front.dom.root, 'renderPostText');
        expect(postText.querySelector('.post-text').textContent).toContain('Ward');
        expect(postText.textContent).not.toContain('The tale outlives');
    });

    it('applies chop options to the post text box only', async () => {
        rendered = await renderFace({ ...sagaCreature, chopTop: 7, chopBottom: 9 });
        const root = rendered.front.dom.root;
        expect(chopMargins(sagaRegion(root, 'renderPostText'))).toEqual(['7px', '9px']);
        expect(chopMargins(sagaRegion(root, 'renderPreText'))).toEqual(['0px', '0px']);
        expect(chopMargins(sagaRegion(root))).toEqual(['0px', '0px']);
    });
});
