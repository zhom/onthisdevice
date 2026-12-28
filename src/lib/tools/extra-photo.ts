import type { Tool } from './types'

/**
 * Round-2 batch `photo` — canvas and jsquash image work.
 *
 * Nine tools plus their sibling pages. Every entry here is a real URL with its
 * own copy: sibling pages share a React island but never share body text.
 */
export const tools: Tool[] = [
  /* ───────────────────────── meme / text on image ───────────────────────── */
  {
    slug: 'meme-generator',
    title: 'Meme Generator',
    h1: 'Meme generator without a watermark',
    description:
      'Make a meme with classic Impact captions and text boxes you drag into place. The image keeps its full size and gets no watermark.',
    keywords: ['meme maker', 'impact font meme', 'caption image', 'no watermark meme'],
    category: 'image-edit',
    icon: 'Smile',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'],
    faqs: [
      {
        q: 'Will there be a watermark on my meme?',
        a: 'No. You get the image as you see it.',
      },
      {
        q: 'Why does my text not look like Impact?',
        a: 'Impact comes with Windows and macOS but not with Android and most Linux systems. The tool then uses the heaviest font on your device.',
      },
      {
        q: 'Can I put text below the image instead of on top of it?',
        a: 'Yes. Use the “white space below” slider to add a bar, then drag the caption into it.',
      },
      {
        q: 'Does the meme keep the original resolution?',
        a: 'Yes. The text is drawn at the full size of the image, so it stays sharp.',
      },
      {
        q: 'Is my template image uploaded anywhere?',
        a: 'No. The meme is made in this browser tab.',
      },
    ],
    related: ['add-text-to-image', 'combine-images', 'compress-image-to-100kb', 'image-color-picker'],
    updated: '2026-12-28',
  },
  {
    slug: 'add-text-to-image',
    title: 'Add Text to Image',
    h1: 'Add text to an image',
    description:
      'Add text to an image as a caption, label or watermark. Set the font, size, color, outline and shadow, drag it into place and save as PNG or JPG.',
    keywords: ['write on photo', 'caption photo', 'text over image', 'photo text editor'],
    category: 'image-edit',
    icon: 'Type',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'],
    faqs: [
      {
        q: 'Can I add more than one piece of text?',
        a: 'Yes. Press “Add text box” for each one. Every box has its own settings.',
      },
      {
        q: 'How do I make text readable over a busy photo?',
        a: 'Add a thin dark outline (5–10%) or a drop shadow.',
      },
      {
        q: 'Which fonts can I use?',
        a: 'The fonts on your device. The list has the common ones of Windows, macOS, iOS and Android.',
      },
      {
        q: 'Can I use this to watermark my photos?',
        a: 'Yes. A watermark discourages copying, but a person can crop it or paint over it.',
      },
    ],
    related: ['meme-generator', 'combine-images', 'blur-face-in-photo', 'change-image-dpi'],
    updated: '2026-12-28',
  },

  /* ───────────────────────── masking family ───────────────────────── */
  {
    slug: 'blur-face-in-photo',
    title: 'Blur Face in Photo',
    h1: 'Blur faces in a photo',
    description:
      'Find and blur every face in a photo, also small faces in group shots. Keep the faces you choose. The saved photo has no GPS or camera data.',
    keywords: ['face blur', 'blur faces automatically', 'hide face in photo', 'anonymise photo', 'blur people in photo', 'blur crowd'],
    category: 'redact',
    icon: 'ScanFace',
    popular: true,
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
    faqs: [
      {
        q: 'Does it find the faces automatically?',
        a: 'Yes, down to about 10 pixels wide. Faces from the side or from behind can be missed, so check the photo and drag a box over them.',
      },
      {
        q: 'Can I keep some faces visible?',
        a: 'Yes. Click a box to keep that face visible. Click it again to hide it.',
      },
      {
        q: 'Is the photo uploaded?',
        a: 'No. Your browser finds the faces and saves the result. The model downloads once from this site.',
      },
      {
        q: 'Can the blur be undone?',
        a: 'No. The pixels in each box are replaced. Keep the strength at 50% or more, or use the solid fill.',
      },
      {
        q: 'Does it remove the location of the photo?',
        a: 'Yes. The saved file has no EXIF data, GPS position, serial number or embedded thumbnail.',
      },
    ],
    related: ['blur-faces-in-video', 'face-blur-camera', 'blur-license-plate', 'remove-exif-data'],
    updated: '2026-12-28',
  },
  {
    slug: 'pixelate-image',
    title: 'Pixelate Image',
    h1: 'Pixelate an image or part of one',
    description:
      'Pixelate an image or only a part of it. Draw boxes over the areas to hide, or apply the mosaic to the whole picture, and set the block size.',
    keywords: ['mosaic effect', 'pixelate photo', 'block out image', 'pixelate part of picture'],
    category: 'image-edit',
    icon: 'Grid2x2',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
    faqs: [
      {
        q: 'How large should the mosaic blocks be?',
        a: 'So large that you cannot recognize anything: 4–8 blocks across the hidden area.',
      },
      {
        q: 'Is pixelation as safe as blurring?',
        a: 'For faces, yes. For text, use a solid block, because short text such as a license number can be recovered from a mosaic by testing every possible value.',
      },
      {
        q: 'Can I pixelate the whole image?',
        a: 'Yes. Switch on “Apply to the whole image”.',
      },
      {
        q: 'What resolution does the export use?',
        a: 'The full resolution of the original.',
      },
    ],
    related: ['blur-face-in-photo', 'censor-image', 'blur-license-plate', 'compress-image-to-100kb'],
    updated: '2026-12-28',
  },
  {
    slug: 'censor-image',
    title: 'Censor Image',
    h1: 'Censor an image before you share it',
    description:
      'Cover names, addresses, card numbers or faces in an image with a solid bar, blur or mosaic. The pixels under each box are replaced in the file.',
    keywords: ['black bar photo', 'redact image', 'hide information in screenshot', 'cover text in image'],
    category: 'redact',
    icon: 'EyeOff',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
    faqs: [
      {
        q: 'Why is a solid block safer than a blur for text?',
        a: 'Someone can blur every possible short text the same way and compare. A solid fill leaves nothing to compare.',
      },
      {
        q: 'Is this the same as drawing a rectangle in a screenshot app?',
        a: 'It is safer. Many editors store the rectangle as a separate object that anyone can delete. This tool replaces the pixels.',
      },
      {
        q: 'Does the censored file still contain my metadata?',
        a: 'No. EXIF data, GPS position and the embedded thumbnail are removed.',
      },
      {
        q: 'Can I censor a screenshot of a spreadsheet or a bank statement?',
        a: 'Yes. Drag a box over each figure and use the solid block.',
      },
    ],
    related: ['blur-face-in-photo', 'pixelate-image', 'remove-exif-data', 'image-metadata-viewer'],
    updated: '2026-12-28',
  },
  {
    slug: 'blur-license-plate',
    title: 'Blur License Plate',
    h1: 'Blur or cover a license plate',
    description:
      'Find the license plates in your car photos and cover them with a solid block or a blur. Save one photo or a ZIP, without the GPS tag.',
    keywords: ['hide number plate', 'blur license plate automatically', 'blur car registration', 'anonymise car photo', 'blur plate online'],
    category: 'redact',
    icon: 'Car',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
    faqs: [
      {
        q: 'Does it find the plates automatically?',
        a: 'Yes, for European, UK and US plates, also at an angle. Small plates far away can be missed, and stickers are sometimes marked. Click a box to keep it visible, or drag to add one.',
      },
      {
        q: 'Blur or solid block for a plate?',
        a: 'Solid block, the default. A blurred plate can sometimes be read by testing every possible plate.',
      },
      {
        q: 'Why hide a plate on a listing photo?',
        a: 'A plate links a car to its owner. Together with the street and the GPS tag, it can show where the car is parked.',
      },
      {
        q: 'Can I do several photos of the same car?',
        a: 'Yes. Drop all the photos at once and save them one by one or as a ZIP.',
      },
      {
        q: 'Are the photos uploaded?',
        a: 'No. The photos are checked and saved in your browser. The model downloads once from this site.',
      },
    ],
    related: ['blur-face-in-photo', 'censor-image', 'remove-exif-data', 'blur-faces-in-video'],
    updated: '2026-12-28',
  },

  /* ───────────────────────── combine family ───────────────────────── */
  {
    slug: 'combine-images',
    title: 'Combine Images',
    h1: 'Combine images into one file',
    description:
      'Combine images into one file, side by side, stacked or in a grid. Set the gap, background color and rounded corners, and drag to change the order.',
    keywords: ['merge photos', 'join images', 'stack images', 'image combiner'],
    category: 'image-edit',
    icon: 'Combine',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'],
    faqs: [
      {
        q: 'How many images can I combine?',
        a: 'As many as the memory of your device allows.',
      },
      {
        q: 'What happens when the images are different sizes?',
        a: 'You choose: keep the sizes and add background, scale all to the smallest, or scale all to the largest.',
      },
      {
        q: 'Can I keep a transparent background?',
        a: 'Yes. Switch on “Transparent background” and export as PNG or WebP.',
      },
      {
        q: 'How do I change the order?',
        a: 'Drag the file chips above the preview. The order is left to right, top to bottom, or row by row in the grid.',
      },
    ],
    related: ['merge-images-side-by-side', 'photo-collage-maker', 'meme-generator', 'compress-image-to-1mb'],
    updated: '2026-12-28',
  },
  {
    slug: 'merge-images-side-by-side',
    title: 'Merge Images Side by Side',
    h1: 'Merge images side by side',
    description:
      'Put two or more photos next to each other in one image, with matched heights, a gap you set and a background color.',
    keywords: ['photos next to each other', 'before after image', 'two pictures one image', 'horizontal merge'],
    category: 'image-edit',
    icon: 'Columns2',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
    faqs: [
      {
        q: 'How do I make a before-and-after image?',
        a: 'Add the before photo first, then the after. Choose “Scale all to the smallest” and add a gap of 10–20 px.',
      },
      {
        q: 'What happens when the two photos have different heights?',
        a: 'With matching on, both get the same height. With matching off, the shorter one gets a band of background color.',
      },
      {
        q: 'Can I stack them vertically instead?',
        a: 'Yes. Change the direction to “Stacked”.',
      },
      {
        q: 'Will the merged file lose quality?',
        a: 'Not as PNG. A JPG at low quality loses detail.',
      },
    ],
    related: ['combine-images', 'photo-collage-maker', 'compress-image-to-200kb', 'add-text-to-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'photo-collage-maker',
    title: 'Photo Collage Maker',
    h1: 'Make a photo collage',
    description:
      'Arrange your photos in a grid and set the number of columns, the gap, rounded corners and the background color. Save the collage as PNG or JPG.',
    keywords: ['collage maker', 'photo grid', 'picture collage', 'grid layout photos'],
    category: 'image-edit',
    icon: 'LayoutGrid',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
    faqs: [
      {
        q: 'How do I choose the number of columns?',
        a: 'Four photos in 2 columns, nine in 3 and sixteen in 4 give a square collage. One column gives a tall strip.',
      },
      {
        q: 'Why are some photos smaller than their grid cell?',
        a: 'Every cell has the size of the largest photo, and no photo is cropped. The alignment setting moves the photos in their cells.',
      },
      {
        q: 'Can I print the collage?',
        a: 'Yes. Export as PNG, then set 300 DPI with Change Image DPI.',
      },
      {
        q: 'Is there a limit on photo count or file size?',
        a: 'Only the memory of your device. If the browser is slow, make the photos smaller first.',
      },
    ],
    related: ['combine-images', 'merge-images-side-by-side', 'change-image-dpi', 'compress-image-to-1mb'],
    updated: '2026-12-28',
  },

  /* ───────────────────────── passport, colour, DPI ───────────────────────── */
  {
    slug: 'passport-photo-maker',
    title: 'Passport Photo Maker',
    h1: 'Make a passport photo in any country size',
    description:
      'Crop a passport photo to US 2×2 in, UK/EU 35×45 mm, Schengen, India or China sizes at 300 DPI, with head-height guides and a printable 4×6 sheet.',
    keywords: ['passport photo', 'visa photo size', '2x2 photo', '35x45mm photo'],
    category: 'image-edit',
    icon: 'IdCard',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
    faqs: [
      {
        q: 'Do you remove the background automatically?',
        a: 'The tool can turn a plain, evenly lit wall white. It does not cut you out of another background. Check first if your authority accepts an edited background.',
      },
      {
        q: 'How do I get the head height right?',
        a: 'Put the two dashed guides on the crown of the head and the bottom of the chin. Then zoom until the measured height is inside the range for your document.',
      },
      {
        q: 'What DPI should I use?',
        a: '300 DPI. Use 600 only if a photo lab asks for it, and 200 only if an online form limits the file size.',
      },
      {
        q: 'How do I print the photos at the right size?',
        a: 'Download the 6 × 4 inch sheet and print it at 100%, with “fit to page” off. Photo print services also accept it as a 6 × 4 print.',
      },
      {
        q: 'Is my face uploaded to a server?',
        a: 'No. The photo is cropped in this browser tab.',
      },
    ],
    related: ['change-image-dpi', 'compress-image-to-100kb', 'blur-face-in-photo', 'combine-images'],
    updated: '2026-12-28',
  },
  {
    slug: 'image-color-picker',
    title: 'Image Color Picker',
    h1: 'Pick a color from an image',
    description:
      'Pick any pixel of an image with a magnifier and copy its color as HEX, RGB, HSL or Swift. Keep a history and get the main colors of the image.',
    keywords: ['eyedropper', 'hex from image', 'colour from photo', 'palette extractor'],
    category: 'image-edit',
    icon: 'Pipette',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp'],
    faqs: [
      {
        q: 'How precise is the picker?',
        a: 'It reads the single pixel you click in the full-size image. The magnifier shows the 11 × 11 pixels around it.',
      },
      {
        q: 'Can I use it without a mouse?',
        a: 'Yes. Press Tab to reach the image, use the arrow keys to move (Shift for ten pixels), and press Enter to pick.',
      },
      {
        q: 'How is the palette calculated?',
        a: 'With the median cut method: similar pixels are grouped, and each swatch is the average of one group. The percentage is its share of the image.',
      },
      {
        q: 'Why does a JPG photo of a flat color give slightly different values?',
        a: 'JPEG changes the pixels a little, mostly near edges. Pick from the middle of the area, or use a PNG.',
      },
    ],
    related: ['meme-generator', 'combine-images', 'hex-to-rgb-converter', 'image-metadata-viewer'],
    updated: '2026-12-28',
  },

  /* ───────────────────────── compress-to-size family ───────────────────────── */
  {
    slug: 'compress-image-to-100kb',
    title: 'Compress Image to 100KB',
    h1: 'Compress an image to 100 KB',
    description:
      'Compress an image to 100 KB or less. The tool searches for the best quality under the limit and lists every attempt.',
    keywords: ['reduce image to 100kb', 'image size 100kb', 'photo under 100kb', 'compress jpg 100kb'],
    category: 'image-edit',
    icon: 'Gauge',
    popular: true,
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
    faqs: [
      {
        q: 'How does it reach the size?',
        a: 'It encodes the image at quality 92 and then tries other settings until it finds the highest one that fits, in about ten attempts.',
      },
      {
        q: 'Is 100 KB 100,000 or 102,400 bytes?',
        a: 'The tool uses 1 KB = 1024 bytes and aims 2% under the limit, so the file fits both.',
      },
      {
        q: 'What if quality alone cannot get there?',
        a: 'The tool also makes the image smaller in pixels. You can turn that off.',
      },
      {
        q: 'Can I do a whole batch?',
        a: 'Yes. Each image is compressed to the same target, and you can download them as one ZIP.',
      },
    ],
    related: [
      'compress-image-to-50kb',
      'compress-image-to-200kb',
      'compress-jpeg-to-100kb',
      'reduce-image-size-in-kb',
      'compress-image',
    ],
    updated: '2026-12-28',
  },
  {
    slug: 'compress-image-to-20kb',
    title: 'Compress Image to 20KB',
    h1: 'Compress an image to 20 KB',
    description:
      'Compress an image to 20 KB for exam and government forms. When a lower quality is not enough, the tool also reduces the pixel size.',
    keywords: ['image 20kb', 'photo under 20kb', 'signature 20kb', 'compress to 20kb'],
    category: 'image-edit',
    icon: 'Gauge',
    accepts: ['jpg', 'jpeg', 'png', 'webp'],
    faqs: [
      {
        q: 'Can a photo fit in 20 KB?',
        a: 'Yes, at about 300 × 400 pixels. Signatures and scanned documents fit more easily.',
      },
      {
        q: 'What can I do when the result looks blocky?',
        a: 'Crop tightly before you compress. A tight crop at 20 KB looks much better than a full scene.',
      },
      {
        q: 'Which format is best at this size?',
        a: 'WebP keeps 25–35% more detail than JPEG. Use JPEG if the form asks for .jpg.',
      },
      {
        q: 'Do the proportions stay the same?',
        a: 'Yes. Width and height are scaled by the same factor.',
      },
    ],
    related: ['compress-image-to-50kb', 'compress-image-to-100kb', 'reduce-image-size-in-kb', 'compress-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'compress-image-to-50kb',
    title: 'Compress Image to 50KB',
    h1: 'Compress an image to 50 KB',
    description:
      'Compress an image to 50 KB for job portals, exam forms and ID uploads. The result shows each search step and the final size.',
    keywords: ['image 50kb', 'photo under 50kb', 'compress to 50kb', 'passport photo 50kb'],
    category: 'image-edit',
    icon: 'Gauge',
    accepts: ['jpg', 'jpeg', 'png', 'webp'],
    faqs: [
      {
        q: 'What size photo fits comfortably in 50 KB?',
        a: 'A portrait of about 600 × 800 pixels. Scenes with many details must be smaller.',
      },
      {
        q: 'What if the form wants a size between 20 and 50 KB?',
        a: 'Set the target to 50 KB. If the result is below 20 KB, use a larger source image.',
      },
      {
        q: 'Does compressing twice make it smaller?',
        a: 'Yes, but it looks worse each time. Always start from the original.',
      },
      {
        q: 'Can I keep a PNG as a PNG?',
        a: 'Yes, but the tool can then only reduce the pixel size. A photo looks much better as JPG or WebP at 50 KB.',
      },
    ],
    related: ['compress-image-to-20kb', 'compress-image-to-100kb', 'compress-image-to-200kb', 'passport-photo-maker'],
    updated: '2026-12-28',
  },
  {
    slug: 'compress-image-to-200kb',
    title: 'Compress Image to 200KB',
    h1: 'Compress an image to 200 KB',
    description:
      'Compress an image to 200 KB, a size that suits full-width web images and most application forms. A 1600 px photo usually fits at quality 75–82.',
    keywords: ['image 200kb', 'compress to 200kb', 'photo under 200kb', 'reduce jpg to 200kb'],
    category: 'image-edit',
    icon: 'Gauge',
    accepts: ['jpg', 'jpeg', 'png', 'webp'],
    faqs: [
      {
        q: 'Is 200 KB enough for a good-looking web image?',
        a: 'Yes. A 1600 px wide photo at quality 75–82 is usually between 120 and 200 KB.',
      },
      {
        q: 'Should I resize as well?',
        a: 'Usually. A 4000 px photo shown at 800 px has 25 times more pixels than it needs. Set a maximum width, and the same 200 KB looks sharper.',
      },
      {
        q: 'Does it remove metadata?',
        a: 'Yes. EXIF data, color profiles and camera thumbnails can take 20–80 KB.',
      },
      {
        q: 'Can I compress a batch to the same limit?',
        a: 'Yes. Each image is compressed to the same target, and you can download them as one ZIP.',
      },
    ],
    related: ['compress-image-to-100kb', 'compress-image-to-500kb', 'reduce-image-size-in-kb', 'compress-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'compress-image-to-500kb',
    title: 'Compress Image to 500KB',
    h1: 'Compress an image to 500 KB',
    description:
      'Compress an image to 500 KB for email attachments, forum posts and marketplace listings. Most phone photos fit at quality 82–90.',
    keywords: ['image 500kb', 'compress to 500kb', 'photo under 500kb', 'email photo size'],
    category: 'image-edit',
    icon: 'Gauge',
    accepts: ['jpg', 'jpeg', 'png', 'webp'],
    faqs: [
      {
        q: 'Will 500 KB visibly damage my photo?',
        a: 'Rarely. Most 12-megapixel photos get a quality of 82–90, and you do not see artifacts at normal size.',
      },
      {
        q: 'How many photos fit in a 25 MB email?',
        a: 'About 35. Email encoding makes attachments a third larger.',
      },
      {
        q: 'Is WebP safe to email?',
        a: 'Most mail apps show it, but some older ones do not. JPG is safer.',
      },
      {
        q: 'Can I keep the original dimensions?',
        a: 'Yes. Switch off “Shrink if quality is not enough”. At 500 KB, the tool rarely needs to resize.',
      },
    ],
    related: ['compress-image-to-200kb', 'compress-image-to-1mb', 'compress-image', 'blur-license-plate'],
    updated: '2026-12-28',
  },
  {
    slug: 'compress-image-to-1mb',
    title: 'Compress Image to 1MB',
    h1: 'Compress an image to 1 MB',
    description:
      'Compress an image to 1 MB for CMS uploads and print previews. A 24-megapixel photo usually fits at quality 70–80 with no change to its resolution.',
    keywords: ['image 1mb', 'compress to 1mb', 'photo under 1mb', 'reduce photo size 1mb'],
    category: 'image-edit',
    icon: 'Gauge',
    accepts: ['jpg', 'jpeg', 'png', 'webp'],
    faqs: [
      {
        q: 'Can I keep the full resolution at 1 MB?',
        a: 'Usually yes, even for a 24-megapixel photo.',
      },
      {
        q: 'Is 1 MB good enough for printing?',
        a: 'For a 6 × 4 in print, yes. For larger prints, the pixel dimensions decide: you need about 240–300 pixels per inch.',
      },
      {
        q: 'How do I know how much quality I lost?',
        a: 'Open “Show the search” in the result. It lists every attempt with its quality and size.',
      },
      {
        q: 'Does a target of 1 MB mean 1,000,000 bytes?',
        a: 'The tool uses 1 MB = 1,048,576 bytes and aims 2% under. If your form counts 1,000,000 bytes, type 970 KB as the target.',
      },
    ],
    related: ['compress-image-to-500kb', 'compress-image-to-200kb', 'photo-collage-maker', 'compress-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'compress-jpeg-to-100kb',
    title: 'Compress JPEG to 100KB',
    h1: 'Compress a JPEG to 100 KB',
    description:
      'Compress a JPEG to 100 KB with the MozJPEG encoder. The tool tries several quality settings and keeps the best one that fits.',
    keywords: ['jpeg 100kb', 'jpg under 100kb', 'reduce jpeg size', 'mozjpeg compress'],
    category: 'image-edit',
    icon: 'Gauge',
    accepts: ['jpg', 'jpeg'],
    faqs: [
      {
        q: 'What encoder is used?',
        a: 'MozJPEG. Its files are 5–15% smaller than those of the encoder in your browser at the same visible quality.',
      },
      {
        q: 'Does re-encoding a JPEG lose quality?',
        a: 'Yes, a little each time. Start from the best copy you have.',
      },
      {
        q: 'Why is my 100 KB photo blurrier than another one?',
        a: 'Plain backgrounds and portraits compress well. Leaves, water, fabric and film grain compress badly.',
      },
      {
        q: 'Can it output WebP instead?',
        a: 'Yes. WebP keeps more detail at 100 KB. Use JPG if the site needs it.',
      },
    ],
    related: ['compress-image-to-100kb', 'compress-png-to-100kb', 'compress-image-to-200kb', 'jpg-to-webp'],
    updated: '2026-12-28',
  },
  {
    slug: 'compress-png-to-100kb',
    title: 'Compress PNG to 100KB',
    h1: 'Compress a PNG to 100 KB',
    description:
      'Compress a PNG to 100 KB. Keep it lossless and let the tool reduce the pixel size, or convert a photo to JPG or WebP for a much smaller file.',
    keywords: ['png 100kb', 'reduce png size', 'png under 100kb', 'shrink png'],
    category: 'image-edit',
    icon: 'Gauge',
    accepts: ['png'],
    faqs: [
      {
        q: 'Why is there no quality slider for PNG?',
        a: 'PNG is lossless. The only way to make it smaller is fewer pixels, so the tool searches for the largest size that fits.',
      },
      {
        q: 'My PNG is a photo. What should I do?',
        a: 'Choose JPG or WebP as the output. A photo as PNG is often ten times larger than a JPEG that looks the same.',
      },
      {
        q: 'Will I lose transparency?',
        a: 'Not with PNG or WebP. In a JPG, transparent areas become solid.',
      },
      {
        q: 'When should I keep a PNG?',
        a: 'For screenshots, logos, line art and charts, where JPEG puts halos around the letters.',
      },
    ],
    related: ['compress-image-to-100kb', 'compress-jpeg-to-100kb', 'png-to-jpg', 'png-to-webp'],
    updated: '2026-12-28',
  },
  {
    slug: 'reduce-image-size-in-kb',
    title: 'Reduce Image Size in KB',
    h1: 'Reduce image size in KB to any target',
    description:
      'Reduce an image to any size in KB you type. The tool searches the quality first, then the dimensions, and shows each step.',
    keywords: ['reduce image size kb', 'custom size compress', 'image size reducer', 'resize photo kb'],
    category: 'image-edit',
    icon: 'ArrowDownWideNarrow',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
    faqs: [
      {
        q: 'What target should I choose?',
        a: 'The limit of the form. For a range, use the top, because the largest allowed file is the sharpest. Without a number, 200 KB suits the web.',
      },
      {
        q: 'How many attempts does the search take?',
        a: 'About ten for the quality and up to eight more for the size in pixels. The result lists them.',
      },
      {
        q: 'Can I set a maximum width at the same time?',
        a: 'Yes. The tool resizes first and then searches for the quality.',
      },
      {
        q: 'What if the target is impossible?',
        a: 'You get the smallest file the tool could make, with a warning. Crop the image or choose a higher limit.',
      },
    ],
    related: ['compress-image-to-100kb', 'compress-image-to-500kb', 'compress-image', 'resize-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'change-image-dpi',
    title: 'Change Image DPI',
    h1: 'Change image DPI (72 to 300 DPI)',
    description:
      'Change the DPI of a JPG or PNG without touching the pixels, or resize the image to an exact print size. See how large it prints.',
    keywords: ['300 dpi converter', 'change dpi of image', 'image resolution dpi', 'set dpi jpg'],
    category: 'image-edit',
    icon: 'Ruler',
    accepts: ['jpg', 'jpeg', 'png'],
    faqs: [
      {
        q: 'Does changing DPI improve image quality?',
        a: 'No. DPI only tells a printer how large one pixel is. A 600 × 600 image prints at 2 × 2 inches at 300 DPI and at 8.3 inches at 72 DPI, with the same pixels.',
      },
      {
        q: 'Why do forms ask for 300 DPI?',
        a: 'Their software reads the tag to set the print size. A file without a tag counts as 72 DPI and prints about four times too large.',
      },
      {
        q: 'Where is the DPI stored?',
        a: 'In a JPEG, in the JFIF header and often in the EXIF data. In a PNG, in the pHYs chunk. The tool changes all of them.',
      },
      {
        q: 'What is the resample mode for?',
        a: 'For an exact print size. For example, 4 × 6 inches at 300 DPI becomes 1200 × 1800 pixels. The tool warns you when it must enlarge the image.',
      },
      {
        q: 'Why can I not set the DPI of a WebP or GIF?',
        a: 'These formats have no DPI value. Convert to JPG or PNG first.',
      },
    ],
    related: ['passport-photo-maker', 'resize-image', 'compress-image-to-1mb', 'image-metadata-viewer'],
    updated: '2026-12-28',
  },

  /* ───────────────────────── icons ───────────────────────── */
  {
    slug: 'png-to-ico',
    title: 'PNG to ICO Converter',
    h1: 'PNG to ICO converter (multi-size favicon)',
    description:
      'Convert PNG to ICO: one favicon file with 16, 32, 48 and 256 px images, plus the HTML link tags to copy into your page.',
    keywords: ['favicon ico', 'png to icon', 'ico converter', 'make favicon'],
    category: 'image-convert',
    icon: 'Boxes',
    popular: true,
    accepts: ['png', 'jpg', 'jpeg', 'webp', 'avif'],
    faqs: [
      {
        q: 'Why does an .ico need several sizes?',
        a: '16 px is for the browser tab, 32 px for the taskbar, 48 px for the Windows desktop and 256 px for large icons. One large image scaled to 16 px looks unclear.',
      },
      {
        q: 'Are the images inside stored as PNG or BMP?',
        a: 'PNG, which Windows Vista and later can read. It is much smaller than BMP.',
      },
      {
        q: 'My logo is not square. What happens?',
        a: 'It gets transparent space around it, or a color you type. With padding off, it is stretched.',
      },
      {
        q: 'Where do I put the file?',
        a: 'At the root of your site as /favicon.ico. The page also shows link tags for an SVG icon and an Apple touch icon.',
      },
      {
        q: 'Is anything uploaded?',
        a: 'No. The icon is made in this browser tab.',
      },
    ],
    related: ['ico-to-png', 'favicon-generator', 'png-to-webp', 'resize-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'ico-to-png',
    title: 'ICO to PNG Converter',
    h1: 'ICO to PNG converter',
    description:
      'Convert ICO to PNG: extract every image in an .ico file as a PNG, also old 4-bit and 8-bit BMP images with their transparency.',
    keywords: ['ico to png', 'extract icon', 'open ico file', 'convert favicon to png'],
    category: 'image-convert',
    icon: 'FileImage',
    accepts: ['ico'],
    faqs: [
      {
        q: 'Why does one .ico produce several PNGs?',
        a: 'An .ico file holds the same icon in several sizes and color depths. You get each one as a file.',
      },
      {
        q: 'Can it read old Windows icons?',
        a: 'Yes, with 1, 4, 8, 24 and 32 bits per pixel, and with their transparency.',
      },
      {
        q: 'Does the quality change?',
        a: 'No. PNG images are copied unchanged, and BMP images are converted without loss.',
      },
      {
        q: 'Does it work with .cur cursor files?',
        a: 'Yes, the images do. The click position is lost, because PNG cannot store it.',
      },
    ],
    related: ['png-to-ico', 'favicon-generator', 'image-metadata-viewer', 'png-to-jpg'],
    updated: '2026-12-28',
  },

  /* ───────────────────────── ratio calculators ───────────────────────── */
  {
    slug: 'aspect-ratio-calculator',
    title: 'Aspect Ratio Calculator',
    h1: 'Aspect ratio calculator',
    description:
      'Find the missing width or height for an aspect ratio, simplify W:H and see the megapixels. Presets for 16:9, 4:5 and 9:16.',
    keywords: ['ratio calculator', '16:9 calculator', 'resize proportionally', 'pixel ratio'],
    category: 'units',
    icon: 'Proportions',
    popular: true,
    faqs: [
      {
        q: 'How do I keep an image proportional when resizing?',
        a: 'Type the original width and height as the ratio, then the new width. New height = new width × ratio height ÷ ratio width.',
      },
      {
        q: 'What ratio is 1920 × 1080?',
        a: '16:9. Both numbers divided by 120 give 16 and 9.',
      },
      {
        q: 'Why is 21:9 shown as 64:27?',
        a: '“21:9” is a marketing name. A 2560 × 1080 screen has a ratio of 64:27, which is 2.370:1. A true 21:9 is 2.333:1.',
      },
      {
        q: 'What are the common social media ratios?',
        a: '1:1 for a square post, 4:5 for the tallest portrait post, 9:16 for Stories, Reels, Shorts and TikTok, and 16:9 for YouTube. All are presets.',
      },
      {
        q: 'Does a ratio have to use whole numbers?',
        a: 'No. You can type decimals, for example 2.39:1 for cinema or 1.414:1 for ISO paper.',
      },
    ],
    related: ['screen-size-calculator', 'resize-image', 'crop-video', 'combine-images'],
    updated: '2026-12-28',
  },
  {
    slug: 'screen-size-calculator',
    title: 'Screen Size Calculator',
    h1: 'Screen size calculator: diagonal to width and height',
    description:
      'Convert a screen diagonal to width, height, area and pixel density for any aspect ratio, with the calculation shown.',
    keywords: ['tv size calculator', 'monitor dimensions', 'ppi calculator', 'screen diagonal to width'],
    category: 'units',
    icon: 'Monitor',
    faqs: [
      {
        q: 'How wide is a 27-inch monitor?',
        a: 'A 16:9 screen is about 23.5 inches (59.8 cm) wide and 13.2 inches (33.6 cm) tall, plus the frame and the stand.',
      },
      {
        q: 'Why are two screens with the same diagonal different sizes?',
        a: 'Their shapes differ. A 34-inch 21:9 screen is wider and shorter than a 34-inch 16:9 screen.',
      },
      {
        q: 'What is a good PPI?',
        a: '90–110 PPI is usual on a desk (a 27-inch 1440p screen has 109). 140–180 looks sharper, and above about 200 you cannot see single pixels at normal distance.',
      },
      {
        q: 'How is the width calculated?',
        a: 'With r = width ÷ height: width = diagonal × r ÷ √(r² + 1), and height = diagonal ÷ √(r² + 1). The page shows this with your numbers.',
      },
      {
        q: 'Does this work for phones and tablets?',
        a: 'Yes. Type the diagonal and the ratio, for example 19.5:9 or 20:9 for phones and 4:3 or 3:2 for tablets. Add the resolution to get the pixel density.',
      },
    ],
    related: ['aspect-ratio-calculator', 'cm-to-inches', 'px-to-rem-converter', 'resize-image'],
    updated: '2026-12-28',
  },
]
