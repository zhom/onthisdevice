import type { Tool } from '../types'

const updated = '2026-12-28'
const accepts = ['jpg', 'jpeg', 'png', 'webp', 'avif']
const upload = {
  q: 'Is my image uploaded?',
  a: 'No. The model runs in this browser tab. Its file downloads once from this site and then works offline.',
}
const speed = {
  q: 'How long does it take?',
  a: 'A few seconds for a typical image with WebGPU. Without it, about 4 seconds for each 128 by 128 pixel part. The tool shows an estimate first.',
}
const limit = {
  q: 'Is there a size limit?',
  a: 'The result can be up to 16 megapixels at 4x and 64 megapixels at 2x, the largest image a browser can draw.',
}

export const tools: Tool[] = [
  {
    slug: 'image-upscaler',
    title: 'Image Upscaler',
    h1: 'AI image upscaler',
    description: 'Upscale images 2x or 4x with an AI model that redraws edges and texture, so the result stays sharp. It runs in your browser and adds no watermark.',
    keywords: ['ai upscaler', 'upscale image', 'image enlarger', 'super resolution', 'enlarge image without losing quality', 'photo upscaler'],
    category: 'ai',
    icon: 'ImageUpscale',
    popular: true,
    accepts,
    faqs: [
      { q: 'How is this better than resizing?', a: 'Resizing spreads the same pixels over a larger area, so the image gets soft. The model was trained on millions of image pairs and draws the edges and texture that a larger image would have.' },
      speed,
      limit,
      upload,
    ],
    related: ['upscale-image-4x', 'enhance-photo', 'remove-background', 'resize-image'],
    updated,
  },
  {
    slug: 'upscale-image-4x',
    title: 'Upscale Image 4x',
    h1: 'Upscale an image 4x',
    description: 'Make an image 4 times larger with an AI upscaling model: 500 px becomes 2000 px with sharp edges. It runs on your device and adds no watermark.',
    keywords: ['4x upscale', 'upscale 400%', 'quadruple image size', '4x image enlarger', 'ai upscale 4x'],
    category: 'ai',
    icon: 'Maximize2',
    accepts,
    faqs: [
      { q: 'What does 4x mean?', a: 'The width and the height are both 4 times larger, so the image has 16 times as many pixels. 500 by 400 pixels becomes 2000 by 1600.' },
      speed,
      limit,
      upload,
    ],
    related: ['image-upscaler', 'increase-image-resolution', 'anime-upscaler', 'change-image-dpi'],
    updated,
  },
  {
    slug: 'increase-image-resolution',
    title: 'Increase Image Resolution',
    h1: 'Increase image resolution',
    description: 'Increase the resolution of a low-quality image with AI: 2 or 4 times the width and height, with clean edges and less noise. Works offline.',
    keywords: ['improve image resolution', 'low resolution to high resolution', 'increase photo resolution', 'make image higher resolution', 'image resolution enhancer'],
    category: 'ai',
    icon: 'Expand',
    accepts,
    faqs: [
      { q: 'Does it change the DPI?', a: 'No, it adds pixels. DPI is a print setting that says how many pixels go into an inch. To set it after upscaling, use the DPI tool.' },
      { q: 'Can it fix a very blurry photo?', a: 'It removes mild blur and compression noise. A photo that is badly out of focus stays soft.' },
      speed,
      upload,
    ],
    related: ['image-upscaler', 'change-image-dpi', 'enhance-photo', 'compress-image'],
    updated,
  },
  {
    slug: 'enhance-photo',
    title: 'Enhance Photo',
    h1: 'Enhance a photo with AI',
    description: 'Clean up a photo with an AI model: less noise and fewer JPEG blocks, sharper edges, at the same size or larger. Runs on your device.',
    keywords: ['photo enhancer', 'ai photo enhancer', 'improve photo quality', 'fix blurry photo', 'remove jpeg artifacts', 'image quality enhancer'],
    category: 'ai',
    icon: 'Sparkles',
    accepts,
    faqs: [
      { q: 'What does it change?', a: 'It removes noise and JPEG blocks and makes edges sharper. Colors, faces and composition stay the same.' },
      { q: 'Why keep the same size?', a: 'The model works at 4 times the size, and the result is made smaller again. The photo gets cleaner at the same width and height.' },
      speed,
      upload,
    ],
    related: ['image-upscaler', 'remove-object-from-photo', 'compress-image', 'grayscale-image'],
    updated,
  },
  {
    slug: 'anime-upscaler',
    title: 'Anime Upscaler',
    h1: 'Upscale anime and drawings',
    description: 'Upscale anime, cartoons, manga and line art 2x or 4x with a model trained on animation. It keeps lines clean and colors flat. Runs in your browser.',
    keywords: ['anime upscaler', 'waifu upscale', 'upscale drawing', 'cartoon upscaler', 'manga upscaler', 'upscale artwork'],
    category: 'ai',
    icon: 'Brush',
    accepts,
    faqs: [
      { q: 'Why a separate model for drawings?', a: 'It keeps lines crisp and colors flat. A photo model can add texture that does not belong there.' },
      { q: 'Does it work on photos?', a: 'Photos look painted with it. For a photo, choose Photo as the image type.' },
      limit,
      upload,
    ],
    related: ['image-upscaler', 'upscale-image-4x', 'remove-background', 'image-converter'],
    updated,
  },
]
