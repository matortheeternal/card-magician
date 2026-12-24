import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import licenseText from '../../../../LICENSE' with { type: 'text' };
import thirdPartyNotices from '@third-party-notices';

const L = localize('license-modal');

function renderCopyright(line) {
    return `<small class="text-muted">${escapeHTML(line)}</small>`;
}

function renderPackage({ name, version, copyrights }) {
    return (
        `<li>
            <strong>${escapeHTML(name)}</strong>
            <small class="text-muted">${escapeHTML(version ?? '')}</small>
            ${copyrights.map(renderCopyright).join('')}
        </li>`
    );
}

function packageCount(count) {
    return count === 1 ? L`1 package` : L`${count} packages`;
}

function renderGroup({ license, text, packages }) {
    const count = packageCount(packages.length);
    return (
        `<details>
            <summary>
                <strong>${escapeHTML(license)}</strong>
                <small class="text-muted">${escapeHTML(count)}</small>
            </summary>
            <ul>${packages.map(renderPackage).join('')}</ul>
            <pre>${escapeHTML(text)}</pre>
        </details>`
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
                    ${thirdPartyNotices.map(renderGroup).join('')}
                </sl-tab-panel>
            </sl-tab-group>`
        );
    }

    renderActions() {
        return `<sl-button data-click-action="close">${L`Close`}</sl-button>`;
    }
}

registerModal(LicenseModal);
