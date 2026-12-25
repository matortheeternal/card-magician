import BaseAdventureFrame from './BaseAdventureFrame.js';
import PreparedPages from './mixins/PreparedPages.js';
import { resolvePageLayout } from './pageLayout.js';

export default class AdventurePreparedFrame extends BaseAdventureFrame.with(
    PreparedPages,
) {
    static matches(card) {
        return resolvePageLayout(card).pageStyle === 'prepared';
    }
}
