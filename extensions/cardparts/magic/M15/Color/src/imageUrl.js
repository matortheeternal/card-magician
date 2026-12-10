export default async function imageUrl(image) {
    return typeof image === 'string' ? image : image.publish();
}
