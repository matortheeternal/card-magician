import platform from '../../../shared/platformAdapter.js';
import DuplicateArtDelivery from './DuplicateArtDelivery.js';
import NewArtDelivery from './NewArtDelivery.js';

const DELIVERY_TYPES = [
    DuplicateArtDelivery,
    NewArtDelivery
];

function deliveryFor(context) {
    for (const Delivery of DELIVERY_TYPES) {
        const match = Delivery.recognize(context);
        if (match) return new Delivery(context, match);
    }
    return null;
}

async function collectDelivery(delivery, library, root) {
    try {
        const hash = await platform.hashFile(delivery.imagePath);
        return await deliveryFor({ delivery, library, root, hash }).collect();
    } catch (error) {
        log('art-library').warn(`Could not collect ${delivery.imageName}`, error);
        return { failed: true, delivery };
    }
}

export async function collectDeliveries(deliveries, library, root) {
    const results = [];
    for (const delivery of deliveries)
        results.push(await collectDelivery(delivery, library, root));
    return results;
}
