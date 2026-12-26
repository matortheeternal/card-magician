import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import { escapeHTML } from '../../shared/htmlUtils.js';
import platform from '../../shared/platformAdapter.js';
import { openModal } from '../modals/modalManager.js';

const L = localize('about-settings');

const REPOSITORY_URL = 'https://github.com/matortheeternal/card-magician';

const links = [{
    icon: 'github',
    label: L`Source code`,
    url: REPOSITORY_URL
}, {
    icon: 'bug',
    label: L`Report an issue`,
    url: `${REPOSITORY_URL}/issues`
}, {
    icon: 'discord',
    label: L`Join the Discord`,
    url: 'https://discord.gg/abAeJKNhKt'
}, {
    icon: 'heart',
    label: L`Support this project`,
    url: 'https://ko-fi.com/mator'
}];

function renderLink({ icon, label, url }) {
    return (
        `<ltc-button data-url="${url}">
            <ltc-icon data-slot="prefix" name="${icon}"></ltc-icon>
            ${escapeHTML(label)}
        </ltc-button>`
    );
}

export default class AboutSettings extends CardMagicianSettings {
    static id = 'cm-about-settings';
    static parentId = 'cm-application-settings';
    static label = L`About`;
    static groupWeight = -1;

    static async search() {
        return [];
    }

    bind() {
        this.on('click', event => this.openLink(event.target.closest('[data-url]')));
        this.handleEvents('click', {
            viewLicense: () => openModal('cm-license-modal')
        });
    }

    openLink(button) {
        if (!button) return;
        void platform.openUrl(button.dataset.url);
    }

    render() {
        this.innerHTML = (
            `<header>
                <img src="/icons/appIcon.png" alt="">
                <strong>Card Magician</strong>
                <small class="text-muted">${escapeHTML(L`A cross-platform application
                    for authoring custom playing cards.`)}</small>
            </header>
            <dl>
                <dt>${L`Version`}</dt>
                <dd>${appEnvironment.version}</dd>
                <dt>${L`Electron`}</dt>
                <dd>${appEnvironment.runtimeVersion}</dd>
            </dl>
            <section>
                <h3>${L`License`}</h3>
                <p>${escapeHTML(L`Card Magician is free and open source software,
                    released under the MIT License.`)}</p>
                <small class="text-muted">
                    Copyright (c) 2025 mator and contributors
                </small>
                <p>${escapeHTML(L`Card Magician uses open source software, including
                    Electron, Lattice, Bootstrap Icons, and Lucide, under their
                    respective licenses.`)}</p>
                <ltc-button data-click-action="viewLicense">
                    <ltc-icon data-slot="prefix" name="file-text"></ltc-icon>
                    ${escapeHTML(L`View licenses`)}
                </ltc-button>
            </section>
            <section>
                <h3>${L`Links`}</h3>
                <nav>${links.map(renderLink).join('')}</nav>
            </section>
            <small class="text-muted">${escapeHTML(L`Card Magician is unofficial
                and is not affiliated with, endorsed, or sponsored by any game publisher.
                Game names and trademarks belong to their respective owners.`)}</small>`
        );
    }
}

registerSettings(AboutSettings);
