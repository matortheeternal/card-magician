const CARDPART_ASSET_PATH = /^\/?extensions\/cardparts\/(.+?)\/assets\/(.+)$/;

function cardskinPath(assetUrl) {
    const match = CARDPART_ASSET_PATH.exec(decodeURIComponent(assetUrl));
    return match ? `${match[1]}/${match[2]}` : null;
}

export default function cardskinAsset(customColor, pathFor) {
    const binding = customColor?.cardskin;
    const cardskin = binding && activeGame.getCardskin(binding.id);
    if (!cardskin) return null;
    const path = cardskinPath(pathFor(binding.color));
    return cardskin.has(path) ? cardskin.url(path) : null;
}
