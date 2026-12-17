import ShapeMask from './ShapeMask.js';
import NoMask from './NoMask.js';

const L = localize('game-magic-stamps');

const shape = (id, name, backing) => new ShapeMask({
    id, name, backing, shapePath: `stamps/masks/${id}.webp`
});

export default [
    shape('oval', L`Oval`, 'round'),
    shape('triangle', L`Triangle`, 'triangle'),
    shape('acorn', L`Acorn`, 'round'),
    shape('heart', L`Heart`, 'round'),
    new NoMask({ id: 'none', name: L`None` }),
];
