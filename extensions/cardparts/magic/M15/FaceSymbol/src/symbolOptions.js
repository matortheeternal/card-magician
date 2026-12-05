import computeAutoSymbol from './computeAutoSymbol.js';
import { autoColorSymbolId, symbolColors } from './symbolColors.js';

const separator = () => ({ separator: true });

const faceSymbol = (id, name, imagePath, extra) => ({
    id,
    name: name || id.normalizeWords().toTitleCase(),
    ...(id.includes('autodetect') ? {} : { imagePath: imagePath || `${id}.png`}),
    ...(extra ? extra.except('id', 'name', 'imagePath') : {})
});

const autodetectOption = (compute) => ({
    id: 'autodetect',
    name: 'Auto',
    compute
});

const autoColorOption = groupId => ({
    id: `${groupId}/autodetect`,
    name: 'Auto',
    compute: card => autoColorSymbolId(card, groupId)
});

const colorSymbols = groupId => [
    autoColorOption(groupId),
    ...symbolColors.map(opt => faceSymbol(
        `${groupId}/${opt.id}`,
        opt.id.toTitleCase(),
        `${groupId}/${opt.c}.png`,
        opt
    ))
];

const faceSymbolGroup = (groupId, items) => ({
    id: groupId,
    name: groupId.normalizeWords().toTitleCase(),
    items: items || colorSymbols(groupId)
});

export default () => {
    const customFaceSymbols = activeGame.faceSymbolManager.collection.map(
        ({ id, name, image }) => ({ id, name, imageUrl: image.imageUrl })
    );
    return [
        autodetectOption(computeAutoSymbol),
        faceSymbol('none'),
        separator(),
        faceSymbolGroup('modal_front'),
        faceSymbolGroup('modal_back'),
        faceSymbolGroup('sparker'),
        separator(),
        faceSymbolGroup('front', [
            faceSymbol('front_triangle'),
            faceSymbol('day'),
            faceSymbol('moon'),
            faceSymbol('closed_fan'),
            faceSymbol('meld'),
        ]),
        faceSymbolGroup('back', [
            faceSymbol('back_triangle'),
            faceSymbol('night'),
            faceSymbol('eldrazi'),
            faceSymbol('compass'),
            faceSymbol('open_fan'),
            faceSymbol('specialized'),
            faceSymbol('aetherprint'),
        ]),
        separator(),
        faceSymbol('lesson'),
        faceSymbol('comedy'),
        faceSymbol('tragedy'),
        faceSymbolGroup('type', [
            faceSymbol('multitype'),
            faceSymbol('artifact'),
            faceSymbol('battle'),
            faceSymbol('creature'),
            faceSymbol('enchantment'),
            faceSymbol('fortress'),
            faceSymbol('instant'),
            faceSymbol('land'),
            faceSymbol('planeswalker'),
            faceSymbol('sorcery'),
        ]),
        faceSymbolGroup('non_standard', [
            faceSymbol('conspiracy'),
            faceSymbol('dungeon'),
            faceSymbol('emblem', 'Emblem', 'aetherprint.png'),
            faceSymbol('hero'),
            faceSymbol('phenomenon'),
            faceSymbol('plane'),
            faceSymbol('scheme'),
            faceSymbol('vanguard'),
        ]),
        ...(customFaceSymbols.length
            ? [faceSymbolGroup('custom', customFaceSymbols)]
            : []
        )
    ];
};
