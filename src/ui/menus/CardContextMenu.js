import EditMenu from './EditMenu.js';

export default class CardContextMenu extends EditMenu {
    id = 'card-context';

    get items() {
        return super.items.filter(item => item.showInContext);
    }
}
