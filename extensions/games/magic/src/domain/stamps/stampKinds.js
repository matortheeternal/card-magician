const L = localize('game-magic-stamps');

function withDesigns(kind) {
    const design = (id, name) => ({
        id: `${kind.id}-${id}`, name, backing: kind.backing, canonId: kind.id
    });
    return {
        ...kind,
        designs: [
            design('rabbit', L`Rabbit`),
            { ...kind, name: L`Canon` },
            design('top-hat', L`Top Hat`),
            design('cm', L`CM`)
        ]
    };
}

const stampKinds = [
    withDesigns({ id: 'standard', name: L`Standard`, backing: 'round' }),
    withDesigns({
        id: 'universes-beyond', name: L`Universes Beyond`, backing: 'triangle'
    }),
    { id: 'acorn',            name: L`Acorn`,            backing: 'round' },
    { id: 'heart',            name: L`Heart`,            backing: 'round' },
    { id: 'alchemy',          name: L`Alchemy`,          backing: 'round' },
    { id: 'alchemy-old',      name: L`Alchemy (Old)`,    backing: 'round' },
];

export const DEFAULT_STAMP_KIND_ID = 'standard-rabbit';

export const stampKindsWithDesigns = stampKinds
    .flatMap(kind => kind.designs ?? [kind]);

export default stampKinds;
