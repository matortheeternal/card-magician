export default class ImageCrop {
    constructor(width = 0, height = 0, xOffset = 0, yOffset = 0) {
        this.width = width;
        this.height = height;
        this.xOffset = xOffset;
        this.yOffset = yOffset;
    }

    static load(data) {
        return new this(
            data.cropWidth || data.width || 1,
            data.cropHeight || data.height || 1,
            data.xOffset || 0,
            data.yOffset || 0
        );
    }

    static forAspectRatio(width, height, aspectRatio) {
        if (!Number.isFinite(aspectRatio) || aspectRatio <= 0 || !width || !height)
            return new this(width, height);
        const crop = new this(width, height);
        crop.fitAspectRatio(width, height, aspectRatio);
        crop.round();
        crop.clamp(width, height);
        return crop;
    }

    fitAspectRatio(sourceWidth, sourceHeight, aspectRatio) {
        const hasValidRatio = Number.isFinite(aspectRatio) && aspectRatio > 0;
        if (!hasValidRatio || !sourceWidth || !sourceHeight) {
            this.width = sourceWidth;
            this.height = sourceHeight;
            this.xOffset = 0;
            this.yOffset = 0;
            return;
        }
        let width = sourceWidth;
        let height = width / aspectRatio;
        if (height > sourceHeight) {
            height = sourceHeight;
            width = height * aspectRatio;
        }
        this.width = width;
        this.height = height;
        this.xOffset = (sourceWidth - width) / 2;
        this.yOffset = (sourceHeight - height) / 2;
    }

    round() {
        this.width = Math.round(this.width);
        this.height = Math.round(this.height);
        this.xOffset = Math.round(this.xOffset);
        this.yOffset = Math.round(this.yOffset);
    }

    clamp(sourceWidth, sourceHeight, isMove) {
        const maxOffsetX = sourceWidth - (isMove ? this.width : 1);
        const maxOffsetY = sourceHeight - (isMove ? this.height : 1);
        this.xOffset = Math.max(0, Math.min(this.xOffset, maxOffsetX));
        this.yOffset = Math.max(0, Math.min(this.yOffset, maxOffsetY));
        const maxWidth = sourceWidth - this.xOffset;
        const maxHeight = sourceHeight - this.yOffset;
        this.width = Math.min(Math.max(this.width, 1), maxWidth);
        this.height = Math.min(Math.max(this.height, 1), maxHeight);
    }

    save() {
        return {
            cropWidth: this.width,
            cropHeight: this.height,
            xOffset: this.xOffset,
            yOffset: this.yOffset
        };
    }

    clone() {
        return new this.constructor(
            this.width,
            this.height,
            this.xOffset,
            this.yOffset
        );
    }
}
