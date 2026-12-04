const L = localize('game-magic-stamps');

const holo = () => 'holo';
const flat = () => 'flat';
const unstamped = () => null;

export default [{
    id: 'raresHolo',
    name: L`Rares holostamped`,
    finishFor: isRare => isRare ? 'holo' : null
}, {
    id: 'raresHoloOthersFlat',
    name: L`Rares holostamped, others flatstamped`,
    finishFor: isRare => isRare ? 'holo' : 'flat'
}, {
    id: 'allHolo',
    name: L`All holostamped`,
    finishFor: holo
}, {
    id: 'allFlat',
    name: L`All flatstamped`,
    finishFor: flat
}, {
    id: 'none',
    name: L`All unstamped`,
    finishFor: unstamped
}];
