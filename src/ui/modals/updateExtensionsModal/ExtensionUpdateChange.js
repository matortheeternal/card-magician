import ExtensionChange from '../../components/extensionChangeList/ExtensionChange.js';

const L = localize('update-extensions-modal');

const badges = [{
    matches: update => update.isBlocked,
    variant: 'danger',
    label: () => L`Kept back`
}, {
    matches: update => update.isDependency,
    variant: 'neutral',
    label: update => L`Required by ${update.requiredBy.join(', ')}`
}, {
    matches: update => update.isMajor,
    variant: 'warning',
    label: () => L`Major update`
}];

export default class ExtensionUpdateChange extends ExtensionChange {
    constructor(update) {
        super();
        this.update = update;
    }

    get name() {
        return this.update.name;
    }

    get category() {
        return this.update.category;
    }

    get selectable() {
        return this.update.requested;
    }

    get checked() {
        return !this.update.isBlocked;
    }

    get details() {
        const { installedVersion, version } = this.update;
        if (!version) return installedVersion;
        if (!installedVersion) return version;
        return `${installedVersion} → ${version}`;
    }

    get badges() {
        return badges.filter(badge => badge.matches(this.update))
            .map(badge => ({ variant: badge.variant, label: badge.label(this.update) }));
    }

    get tooltipLines() {
        const lines = [this.update.id];
        if (this.update.isBlocked) lines.push(this.update.error.message);
        return lines;
    }
}
