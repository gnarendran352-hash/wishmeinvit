import { rescaleToCanvas } from './src/lib/templateProcessor';

const objects = [
  {
    "type": "image",
    "name": "flower-top",
    "width": 1024,
    "height": 1024,
    "scaleX": 1.0547,
    "scaleY": 0.2734,
    "left": 0,
    "top": 0
  }
];

const rescaled = rescaleToCanvas(objects, 1080, 1920, 1500, 2100);
console.log(rescaled);
