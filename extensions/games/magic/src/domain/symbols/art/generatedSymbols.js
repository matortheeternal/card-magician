import { hybridSymbolUrl, singleSymbolUrl } from './symbolSvg.js';

const single = (face, size) => ({ url: singleSymbolUrl(face, size), oversized: false });
const hybrid = (faces, size) => ({ url: hybridSymbolUrl(faces, size), oversized: true });
const firstColorIsCustom = (sym, art) => art.isCustom(sym.colors[0]);
const firstColorFace = (sym, art) => art.colorFace(sym.colors[0]);

export default [{
    match: (sym, art) => art.isCustom(sym.raw),
    render: (sym, art, size) => art.find(sym.raw).artwork(size)
}, {
    match: (sym, art) =>
        sym.type === 'coloredPhyrexianMana' && firstColorIsCustom(sym, art),
    render: (sym, art, size) => single(art.phyrexianFace(sym.colors[0]), size)
}, {
    match: (sym, art) => sym.type === 'twoColorHybridMana'
        && sym.colors.some(color => art.isCustom(color)),
    render: (sym, art, size) =>
        hybrid(sym.colors.map(color => art.colorFace(color)), size)
}, {
    match: (sym, art) => sym.type === 'genericHybridMana' && firstColorIsCustom(sym, art),
    render: (sym, art, size) => hybrid([art.genericFace, firstColorFace(sym, art)], size)
}, {
    match: (sym, art) =>
        sym.type === 'colorlessHybridMana' && firstColorIsCustom(sym, art),
    render: (sym, art, size) =>
        hybrid([art.colorlessFace, firstColorFace(sym, art)], size)
}];
