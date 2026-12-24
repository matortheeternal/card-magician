const L = localize('module-M15-stamp');

const separator = () => ({ separator: true });

function stampOption(kind, finish, image) {
    return {
        id: activeGame.stamps.stampId(kind.id, finish),
        name: kind.name,
        backing: kind.backing,
        ...image
    };
}

const builtInOption = finish => kind => stampOption(
    kind, finish, { imagePath: `${finish}/${kind.id}.png` }
);

const customOption = finish => kind => stampOption(
    kind, finish, { imageUrl: kind.imageUrls[finish] }
);

function finishOptions(finish, kinds) {
    return [
        ...kinds.builtInKinds.map(builtInOption(finish)),
        ...kinds.customKinds.map(customOption(finish))
    ];
}

function customGroup(kinds) {
    if (!kinds.customKinds.length) return [];
    return [{
        id: 'custom',
        name: L`Custom`,
        items: kinds.customKinds.map(customOption('holo'))
    }];
}

const autodetectOption = {
    id: 'autodetect',
    name: L`Auto`,
    compute: card => activeGame.stamps.defaultStampId(activeProject, card.rarity)
};

export default () => {
    const kinds = activeGame.stamps;
    return [
        autodetectOption,
        { id: 'none', name: L`None` },
        separator(),
        ...kinds.builtInKinds
            .map(kind => kinds.menuOption(kind, builtInOption('holo'))),
        ...customGroup(kinds),
        {
            id: 'flat',
            name: L`Flatstamped`,
            items: finishOptions('flat', kinds)
        }
    ];
};
