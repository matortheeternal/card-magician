import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import licenseText from '../../../../LICENSE' with { type: 'text' };
import { thirdPartyLicense, thirdPartyPackages } from './licenseTexts.js';

const L = localize('license-modal');

function renderCopyright(line) {
    return `<small class="text-muted">${escapeHTML(line)}</small>`;
}

function renderPackage({ name, version, copyrights }, index) {
    return (
        `<li data-index="${index}">
            <div>
                <strong>${escapeHTML(name)}</strong>
                <small class="text-muted">${escapeHTML(version ?? '')}</small>
                ${copyrights.map(renderCopyright).join('')}
            </div>
            <sl-button size="small" data-click-action="toggleLicense">
                <sl-icon slot="prefix" name="file-text"></sl-icon>
                ${L`License`}
            </sl-button>
            <pre hidden></pre>
        </li>`
    );
}

export default class LicenseModal extends Modal {
    static id = 'cm-license-modal';
    title = L`Licenses`;

    renderBody() {
        return (
            `<sl-tab-group>
                <sl-tab slot="nav" panel="card-magician">Card Magician</sl-tab>
                <sl-tab slot="nav" panel="third-party">${L`Third-party software`}</sl-tab>
                <sl-tab-panel name="card-magician">
                    <pre>${escapeHTML(licenseText)}</pre>
                </sl-tab-panel>
                <sl-tab-panel name="third-party">
                    <p class="text-muted">${escapeHTML(L`Card Magician includes the
                        following open source software.`)}</p>
                    <ul>${thirdPartyPackages.map(renderPackage).join('')}</ul>
                </sl-tab-panel>
            </sl-tab-group>`
        );
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            toggleLicense: event => this.toggleLicense(event.target.closest('li'))
        };
    }

    async toggleLicense(item) {
        const text = item.querySelector('pre');
        text.textContent ||= await thirdPartyLicense(Number(item.dataset.index));
        text.hidden = !text.hidden;
    }

    renderActions() {
        return `<sl-button data-click-action="close">${L`Close`}</sl-button>`;
    }
}

registerModal(LicenseModal);
