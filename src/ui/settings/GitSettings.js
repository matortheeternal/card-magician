import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';

const L = localize('settings');

export default class GitSettings extends CardMagicianSettings {
    static id = 'cm-git-settings';
    static parentId = 'cm-application-settings';
    static label = L`Git`;
    static groupWeight = 0;

    static hide() {
        return true;
    }

    render() {
        this.innerHTML = '';
    }
}

registerSettings(GitSettings);
