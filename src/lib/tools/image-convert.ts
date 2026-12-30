import type { Tool } from './types'

const UPDATED = '2026-11-01'

export const tools: Tool[] = [
  {
    slug: 'png-to-jpg',
    title: 'PNG to JPG',
    h1: 'Convert PNG to JPG',
    description:
      'Convert PNG to JPG in batches. Pick a background color for transparent areas, set the JPEG quality, and compare the file sizes.',
    keywords: ['png to jpeg', 'convert png to jpg', 'png jpg converter', 'change png to jpg', 'png to jpg batch'],
    category: 'image-convert',
    icon: 'FileImage',
    popular: true,
    accepts: ['png'],
    faqs: [
      {
        q: 'What happens to transparent areas?',
        a: 'JPG has no transparency, so they get the background color you pick. White is the default.',
      },
      {
        q: 'What quality setting should I use?',
        a: '80–85 for photos. Below about 70, blocks appear around sharp edges. Above 92, the file grows with little visible gain.',
      },
      {
        q: 'Will a PNG screenshot of text look worse as a JPG?',
        a: 'Usually yes, because text gets faint halos. Keep the PNG, or convert it to WebP.',
      },
      {
        q: 'Is the EXIF and color data kept?',
        a: 'No. The JPG has no EXIF data, and the colors are saved as sRGB.',
      },
      {
        q: 'Can I convert a whole folder of PNGs at once?',
        a: 'Yes. Two or more files download as one ZIP.',
      },
    ],
    related: ['jpg-to-png', 'png-to-webp', 'image-converter', 'compress-image', 'resize-image', 'png-to-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'jpg-to-png',
    title: 'JPG to PNG',
    h1: 'Convert JPG to PNG',
    description:
      'Convert JPG to PNG with lossless output. Phone photos keep the right orientation, and a batch of files downloads as one ZIP.',
    keywords: ['jpeg to png', 'convert jpg to png', 'jpg png converter', 'change jpeg to png', 'photo to png'],
    category: 'image-convert',
    icon: 'Image',
    accepts: ['jpg', 'jpeg'],
    faqs: [
      {
        q: 'Does converting JPG to PNG improve the quality?',
        a: 'No. The detail that JPEG removed is gone, and the PNG shows the same picture.',
      },
      {
        q: 'Why is the PNG so much larger than the JPG?',
        a: 'PNG stores every pixel. A 2 MB JPEG photo often becomes a 10–20 MB PNG.',
      },
      {
        q: 'When should I convert JPG to PNG?',
        a: 'When a program accepts only PNG, or when you will edit and save the image many times.',
      },
      {
        q: 'Are photos rotated correctly?',
        a: 'Yes. A portrait photo stays portrait.',
      },
    ],
    related: ['png-to-jpg', 'jpg-to-webp', 'image-converter', 'compress-image', 'resize-image', 'jpg-to-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'png-to-webp',
    title: 'PNG to WebP',
    h1: 'Convert PNG to WebP',
    description:
      'Convert PNG to WebP and keep the transparency. Lossless WebP is usually 20–30% smaller than the same PNG, and lossy WebP much smaller.',
    keywords: ['png to webp converter', 'webp from png', 'compress png as webp', 'png webp batch', 'lossless webp'],
    category: 'image-convert',
    icon: 'Zap',
    accepts: ['png'],
    faqs: [
      {
        q: 'How much smaller will my PNGs get?',
        a: 'Lossless WebP is usually 20–30% smaller. Lossy WebP at quality 80 is often 60–80% smaller.',
      },
      {
        q: 'Should I use lossy or lossless WebP?',
        a: 'Lossless for logos, icons, screenshots and text. Lossy for photos.',
      },
      {
        q: 'Does WebP keep transparency?',
        a: 'Yes, in both modes.',
      },
      {
        q: 'Which browsers and apps can open WebP files?',
        a: 'All current browsers, Windows Photos and macOS Preview. Older Photoshop versions, some email clients and some print services need a PNG or JPG.',
      },
    ],
    related: ['webp-to-png', 'png-to-jpg', 'image-to-avif', 'image-converter', 'compress-image', 'resize-image'],
    updated: UPDATED,
  },
  {
    slug: 'webp-to-png',
    title: 'WebP to PNG',
    h1: 'Convert WebP to PNG',
    description:
      'Convert WebP to PNG so older apps, print shops and upload forms can open the file. The output is lossless, and transparency is kept.',
    keywords: ['webp to png converter', 'save webp as png', 'webp png batch', 'open webp file', 'webp converter'],
    category: 'image-convert',
    icon: 'ImageDown',
    popular: true,
    accepts: ['webp'],
    faqs: [
      {
        q: 'Why can my computer not open a .webp file?',
        a: 'All browsers support WebP, but older desktop programs, print shops and many upload forms do not. PNG opens almost everywhere.',
      },
      {
        q: 'Is anything lost converting WebP to PNG?',
        a: 'No. The PNG has the same pixels as the WebP.',
      },
      {
        q: 'Does an animated WebP convert?',
        a: 'Only the first frame. For the animation, use WebP to GIF.',
      },
      {
        q: 'Can I convert a whole folder at once?',
        a: 'Yes. Two or more files download as one ZIP.',
      },
      {
        q: 'Is the transparency preserved?',
        a: 'Yes, unless you choose a background color.',
      },
    ],
    related: ['png-to-webp', 'webp-to-jpg', 'image-converter', 'avif-to-png', 'compress-image', 'resize-image'],
    updated: UPDATED,
  },
  {
    slug: 'jpg-to-webp',
    title: 'JPG to WebP',
    h1: 'Convert JPG to WebP',
    description:
      'Convert JPG to WebP with a quality slider. The WebP is usually 25–35% smaller than the JPEG at the same visual quality.',
    keywords: ['jpeg to webp', 'convert jpg to webp', 'webp converter', 'shrink jpg for web', 'bulk jpg to webp'],
    category: 'image-convert',
    icon: 'Gauge',
    accepts: ['jpg', 'jpeg'],
    faqs: [
      {
        q: 'How much smaller is WebP than JPEG?',
        a: 'Usually 25–35% at the same visible quality. Smooth images save the most, and noisy photos the least.',
      },
      {
        q: 'Am I losing quality twice?',
        a: 'Yes, but at quality 80 or above you cannot see it.',
      },
      {
        q: 'What quality should I pick for a website?',
        a: 'Start at 80. Large images usually look right at 82–85, and thumbnails at 65–75.',
      },
      {
        q: 'Should I use WebP or AVIF?',
        a: 'AVIF files are often 20–30% smaller than WebP but take much longer to encode, and older browsers cannot show them. WebP is the safe choice.',
      },
    ],
    related: ['webp-to-jpg', 'png-to-webp', 'image-to-avif', 'image-converter', 'compress-image', 'resize-image'],
    updated: UPDATED,
  },
  {
    slug: 'webp-to-jpg',
    title: 'WebP to JPG',
    h1: 'Convert WebP to JPG',
    description:
      'Convert WebP to JPG so any app can open it. Set the JPEG quality, pick a background color for transparent areas, and convert a whole batch.',
    keywords: ['webp to jpeg', 'save webp as jpg', 'webp jpg converter', 'convert webp photo', 'webp to jpg bulk'],
    category: 'image-convert',
    icon: 'ImageUp',
    accepts: ['webp'],
    faqs: [
      {
        q: 'What happens to transparent WebP images?',
        a: 'JPG has no transparency, so they get the background color you choose. White is the default.',
      },
      {
        q: 'Will the JPG be bigger than the WebP?',
        a: 'Often, yes: usually 25–35% larger at a similar quality.',
      },
      {
        q: 'Which quality avoids visible damage?',
        a: '85–90, because the image is already compressed once.',
      },
      {
        q: 'Can I convert dozens of files in one go?',
        a: 'Yes. Two or more files download as one ZIP.',
      },
      {
        q: 'What happens to an animated WebP?',
        a: 'Only the first frame becomes a JPG. For the animation, use WebP to GIF.',
      },
    ],
    related: ['webp-to-png', 'jpg-to-webp', 'png-to-jpg', 'image-converter', 'compress-image', 'resize-image'],
    updated: UPDATED,
  },
  {
    slug: 'image-to-avif',
    title: 'Image to AVIF',
    h1: 'Convert images to AVIF',
    description:
      'Convert JPG, PNG or WebP images to AVIF, with quality and effort controls. An AVIF photo is often half the size of the same JPEG.',
    keywords: ['jpg to avif', 'png to avif', 'webp to avif', 'avif converter', 'avif encoder online'],
    category: 'image-convert',
    icon: 'Sparkles',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'],
    faqs: [
      {
        q: 'Why is AVIF encoding so slow?',
        a: 'The encoder tries many ways to store each part of the image. A large photo can take several seconds. A lower effort is faster and gives a slightly larger file.',
      },
      {
        q: 'What do quality and effort do?',
        a: 'Quality sets how much detail is kept: AVIF at 50 looks about like JPEG at 80. Effort changes only the file size and the time.',
      },
      {
        q: 'How much smaller is AVIF than JPEG?',
        a: 'Photos are usually 40–60% smaller at the same visible quality. For flat graphics, lossless WebP or PNG can be smaller.',
      },
      {
        q: 'Can everyone view AVIF?',
        a: 'Current versions of Chrome, Edge, Firefox and Safari 16 or later. Older desktop programs often cannot, so keep the originals.',
      },
    ],
    related: ['avif-to-jpg', 'avif-to-png', 'jpg-to-webp', 'png-to-webp', 'image-converter', 'compress-image'],
    updated: UPDATED,
  },
  {
    slug: 'avif-to-jpg',
    title: 'AVIF to JPG',
    h1: 'Convert AVIF to JPG',
    description:
      'Convert AVIF to JPG for software that cannot open .avif files. It works even when your browser cannot show AVIF. Batches download as a ZIP.',
    keywords: ['avif to jpeg', 'open avif file', 'avif jpg converter', 'save avif as jpg', 'avif converter'],
    category: 'image-convert',
    icon: 'Aperture',
    accepts: ['avif'],
    faqs: [
      {
        q: 'My software cannot open .avif files. Will this help?',
        a: 'Yes. JPG opens in every system, editor, printer and upload form.',
      },
      {
        q: 'Does it work if my browser has no AVIF support?',
        a: 'Yes. The page has its own AVIF decoder.',
      },
      {
        q: 'Will the JPG look worse than the AVIF?',
        a: 'Slightly. At quality 88 or above, the default, you will hardly see it.',
      },
      {
        q: 'What about transparent AVIF images?',
        a: 'Transparent areas get the background color you choose. To keep the transparency, convert to PNG.',
      },
    ],
    related: ['avif-to-png', 'image-to-avif', 'webp-to-jpg', 'image-converter', 'compress-image', 'resize-image'],
    updated: UPDATED,
  },
  {
    slug: 'avif-to-png',
    title: 'AVIF to PNG',
    h1: 'Convert AVIF to PNG',
    description:
      'Convert AVIF to PNG with lossless output and the transparency kept. Open the result in an image editor that cannot read AVIF.',
    keywords: ['avif to png converter', 'avif transparency', 'open avif in photoshop', 'avif png batch', 'decode avif'],
    category: 'image-convert',
    icon: 'Layers',
    accepts: ['avif'],
    faqs: [
      {
        q: 'Is the transparency kept?',
        a: 'Yes, with soft shadows and rounded corners.',
      },
      {
        q: 'Why is the PNG so much bigger?',
        a: 'PNG is lossless. A 200 KB AVIF photo often becomes a 3–6 MB PNG. For a small file, choose JPG or WebP.',
      },
      {
        q: 'Can Photoshop or GIMP open the result?',
        a: 'Yes. All image editors open PNG.',
      },
      {
        q: 'Does it handle 10-bit or HDR AVIF files?',
        a: 'They are converted to standard 8-bit sRGB. The image looks correct, but the extra brightness range is lost.',
      },
      {
        q: 'Does AVIF to PNG restore the original quality?',
        a: 'No. The PNG shows the same pixels as the AVIF, and detail that AVIF removed is gone.',
      },
    ],
    related: ['avif-to-jpg', 'image-to-avif', 'webp-to-png', 'image-converter', 'compress-image', 'resize-image'],
    updated: UPDATED,
  },
  {
    slug: 'svg-to-png',
    title: 'SVG to PNG',
    h1: 'Convert SVG to PNG',
    description:
      'Convert SVG to PNG at any scale, such as 2× for high-density screens, or at an exact pixel width. Keep the background transparent or add a color.',
    keywords: ['svg to png converter', 'rasterize svg', 'svg png 2x', 'export svg as png', 'svg to image'],
    category: 'image-convert',
    icon: 'Shapes',
    accepts: ['svg'],
    faqs: [
      {
        q: 'What size will the PNG be?',
        a: 'You choose: a scale such as 2×, or an exact width or height.',
      },
      {
        q: 'My SVG has no width or height attribute. What happens?',
        a: 'The tool uses the viewBox. If there is none, the size is 300 × 150 px, so type a width.',
      },
      {
        q: 'Why do my fonts look wrong in the PNG?',
        a: 'The font is not on your device. Convert the text to paths in your editor before you export the SVG.',
      },
      {
        q: 'Is the background transparent?',
        a: 'Yes, by default. You can also choose a background color.',
      },
      {
        q: 'Does it work with SVGs that link to external images?',
        a: 'No. Only images embedded as data: URIs show.',
      },
    ],
    related: ['png-to-jpg', 'image-converter', 'favicon-generator', 'resize-image', 'png-to-webp', 'png-to-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'image-converter',
    title: 'Image Converter',
    h1: 'Convert images to another format',
    description:
      'Convert JPG, PNG, WebP, AVIF, GIF, BMP and SVG images to JPG, PNG, WebP or AVIF. Mix formats in one batch and set the quality.',
    keywords: [
      'convert image format',
      'online image converter',
      'change image format',
      'bulk image converter',
      'free image converter',
    ],
    category: 'image-convert',
    icon: 'Images',
    popular: true,
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp', 'svg'],
    faqs: [
      {
        q: 'Which formats can I convert between?',
        a: 'From JPG, PNG, WebP, AVIF, GIF, BMP and SVG to JPG, PNG, WebP or AVIF. For iPhone photos, use HEIC to JPG.',
      },
      {
        q: 'Can I mix different input formats in one batch?',
        a: 'Yes. Each file is detected separately, and all get the output format you choose.',
      },
      {
        q: 'Is there a file size or file count limit?',
        a: 'Each image can have up to 250 MB. You can add any number of files, but very large images need much memory.',
      },
      {
        q: 'Which output format should I choose?',
        a: 'WebP for websites, AVIF for the smallest file, JPG for old software, and PNG for exact pixels or transparency.',
      },
      {
        q: 'Does converting back and forth degrade the image?',
        a: 'Yes, between lossy formats. Always convert from the original.',
      },
    ],
    related: ['png-to-jpg', 'jpg-to-png', 'webp-to-png', 'image-to-avif', 'svg-to-png', 'compress-image'],
    updated: UPDATED,
  },
]
