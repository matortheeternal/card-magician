const L = localize('game-magic-stamps');

function withDesigns(kind) {
    const design = (id, name) => ({
        id: `${kind.id}-${id}`, name, backing: kind.backing, canonId: kind.id
    });
    return {
        ...kind,
        designs: [
            design('top-hat', L`Top Hat`),
            design('rabbit', L`Rabbit`),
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

export const stampKindsWithDesigns = stampKinds
    .flatMap(kind => [kind, ...(kind.designs ?? [])]);

export default stampKinds;
