import BaseAdventureFrame from './BaseAdventureFrame.js';
import Binding from './mixins/Binding.js';
import LeftPage from './mixins/LeftPage.js';
import RightPage from './mixins/RightPage.js';
import { resolvePageLayout } from './pageLayout.js';

const FLAT_PAGE_STYLES = /flat|omen/;

export default class AdventureFlatFrame extends BaseAdventureFrame.with(
    Binding,
    LeftPage,
    RightPage,
) {
    static matches(card) {
        return FLAT_PAGE_STYLES.test(resolvePageLayout(card).pageStyle);
    }
}
