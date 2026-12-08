const L = localize('appearance');

export const appearanceOptions = {
    scheme: [
        { id: 'system', name: L`System` },
        { id: 'light', name: L`Light` },
        { id: 'dark', name: L`Dark` }
    ],
    theme: [
        { id: 'classic', name: L`Classic` },
        { id: 'grove', name: L`Grove` },
        { id: 'ocean', name: L`Ocean` },
        { id: 'ember', name: L`Ember` },
        { id: 'iris', name: L`Iris` },
        { id: 'mulberry', name: L`Mulberry` },
        { id: 'vampire-blood', name: L`Blood` },
        { id: 'vampire-velvet', name: L`Velvet` },
        { id: 'vampire-neon', name: L`Neon` },
        { id: 'flower', name: L`Flower` },
        { id: 'magma', name: L`Magma` },
        { id: 'midnight', name: L`Midnight` }
    ],
    density: [
        { id: 'compact', name: L`Compact` },
        { id: 'standard', name: L`Standard` },
        { id: 'comfortable', name: L`Comfortable` }
    ],
    contrast: [
        { id: 'standard', name: L`Standard` },
        { id: 'increased', name: L`Increased` }
    ],
    rowColors: [
        { id: 'colored', name: L`Colored` },
        { id: 'plain', name: L`Plain` }
    ]
};

export const appearanceDefaults = Object.freeze({
    scheme: 'dark', theme: 'classic', density: 'standard', contrast: 'standard',
    rowColors: 'colored'
});

export function normalizeAppearance(stored) {
    return Object.fromEntries(Object.entries(appearanceOptions).map(([key, options]) => {
        const value = stored?.[key];
        const valid = options.some(option => option.id === value);
        return [key, valid ? value : appearanceDefaults[key]];
    }));
}
