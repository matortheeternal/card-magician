const L = localize('mobile-actions');

export default
`<ltc-button variant="icon" aria-label="${L`Back`}" data-click-action="back">
    <ltc-icon name="arrow-left"></ltc-icon>
</ltc-button>
<ltc-button variant="icon" aria-label="${L`Home`}" data-click-action="home">
    <ltc-icon name="circle"></ltc-icon>
</ltc-button>
<ltc-button variant="icon" aria-label="${L`Menu`}" data-click-action="menu">
    <ltc-icon name="list"></ltc-icon>
</ltc-button>`;
