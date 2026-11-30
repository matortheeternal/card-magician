const CREATURE_REMOVAL = { polymorph: ['R'], flying: ['G'] };

const EXCEPTION_COLORS = {
    'destroy-creature': CREATURE_REMOVAL,
    'exile-creature': CREATURE_REMOVAL,
    'extra-untap': { 'extra-attack': ['R'], creatures: ['W', 'U'] }
};

export default function withPieDefaults(inspection) {
    const colors = EXCEPTION_COLORS[inspection.id];
    if (!colors) return inspection;
    const exceptions = inspection.exceptions
        .filter(exception => Object.hasOwn(colors, exception.condition))
        .map(exception => ({ ...exception, colors: colors[exception.condition] }));
    return { ...inspection, exceptions };
}
