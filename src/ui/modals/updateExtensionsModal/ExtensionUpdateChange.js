import ExtensionChange from '../../components/extensionChangeList/ExtensionChange.js';

const L = localize('update-extensions-modal');

const badges = [{
    matches: change => change.update.isBlocked,
    variant: 'danger',
    label: () => L`Incompatible`
}, {
    matches: change => change.update.isDependency,
    variant: 'neutral',
    label: change => L`Required by ${change.update.requiredBy.join(', ')}`
}, {
    matches: change => change.update.isMajor,
    variant: 'warning',
    label: () => L`Major update`
}, {
    matches: change => change.ignored,
    variant: 'neutral',
    label: () => L`Ignored`
}];

const ignoreButton = {
    icon: 'eye-slash',
    label: () => L`Ignore this version`
};

const stopIgnoringButton = {
    icon: 'eye',
    label: () => L`Stop ignoring this version`
};

export default class ExtensionUpdateChange extends ExtensionChange {
    constructor(update, { ignored = false } = {}) {
        super();
        this.update = update;
        this.ignored = ignored;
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
        return !this.update.isBlocked && !this.ignored;
    }

    get details() {
        const { installedVersion, version } = this.update;
        if (!version) return installedVersion;
        if (!installedVersion) return version;
        return `${installedVersion} → ${version}`;
    }

    get badges() {
        return badges.filter(badge => badge.matches(this))
            .map(badge => ({ variant: badge.variant, label: badge.label(this) }));
    }

    get tooltipLines() {
        const lines = [this.update.id];
        if (this.update.isBlocked) lines.push(this.update.error.message);
        return lines;
    }

    renderActions(index) {
        if (!this.selectable) return '';
        const button = this.ignored ? stopIgnoringButton : ignoreButton;
        return (
            `<ltc-button variant="icon" aria-label="${button.label()}"
                title="${button.label()}" data-click-action="toggle-ignored"
                data-change-index="${index}">
                <ltc-icon name="${button.icon}"></ltc-icon>
            </ltc-button>`
        );
    }
}
