import CollectionReferences from './CollectionReferences.js';
import StampReferences from './StampReferences.js';
import WatermarkReferences from './WatermarkReferences.js';

export const collectionReferences = {
    faceSymbols: new CollectionReferences({ cardFields: ['faceSymbol'] }),
    manaSymbols: new CollectionReferences({}),
    stamps: new StampReferences({
        cardFields: ['cardStamp'], projectFields: ['defaultStamp']
    }),
    borderColors: new CollectionReferences({
        cardFields: ['borderColor'], projectFields: ['defaultBorderColor']
    }),
    watermarks: new WatermarkReferences({ cardFields: ['watermark'] })
};
