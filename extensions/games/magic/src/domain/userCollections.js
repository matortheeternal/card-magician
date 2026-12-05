const userFileNames = {
    faceSymbols: 'faceSymbols',
    manaSymbols: 'customManaSymbols',
    stamps: 'customStamps',
    borderColors: 'customBorderColors'
};

async function readUserCollection(name) {
    const manager = activeGame.manageCollection({
        path: () => [appEnvironment.paths.data, 'magic', `${name}.yml`]
    });
    await manager.load();
    return manager.collection;
}

async function adoptUserCollection(manager) {
    if (manager.isStored) return;
    const fileName = userFileNames[manager.options.name];
    try {
        const items = await readUserCollection(fileName);
        if (!items.length) return;
        manager.collection = items;
        manager.scheduleSave();
    } catch (error) {
        log('state').warn(`Could not copy ${fileName}.yml into the project`, error);
    }
}

export async function adoptUserCollections(managers) {
    for (const manager of managers) await adoptUserCollection(manager);
}
