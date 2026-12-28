import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'resize-image',
    title: 'Resize Image',
    h1: 'Resize images',
    description:
      'Resize JPG, PNG, WebP or AVIF images by pixels, percentage or a social media preset. Keep the proportions and the original format.',
    keywords: [
      'image resizer',
      'resize photo',
      'change image size',
      'scale image',
      'resize jpg',
      'resize png',
      'bulk image resize',
      'photo dimensions',
    ],
    category: 'image-edit',
    icon: 'Scaling',
    popular: true,
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp'],
    faqs: [
      {
        q: 'Will resizing make my image blurry?',
        a: 'A smaller image stays sharp. A larger one gets softer, because the new pixels are calculated. "Don’t enlarge" is on by default.',
      },
      {
        q: 'Can I resize many images at once?',
        a: 'Yes. All files get the same settings, and each image keeps its own proportions. Download them one by one or as a ZIP.',
      },
      {
        q: 'Does the file stay in its original format?',
        a: 'Yes, by default. AVIF, GIF and BMP files are saved as PNG. You can also choose JPEG, PNG or WebP.',
      },
      {
        q: 'What size should I use for social media?',
        a: '1080 × 1080 for an Instagram square, 1080 × 1920 for stories and Reels, 1280 × 720 for a YouTube thumbnail, 1500 × 500 for an X header and 1584 × 396 for a LinkedIn banner. All are presets.',
      },
    ],
    related: ['compress-image', 'crop-image', 'circle-crop-image', 'jpg-to-png', 'png-to-jpg', 'watermark-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'crop-image',
    title: 'Crop Image',
    h1: 'Crop an image',
    description:
      'Crop an image with a selection box, a preset such as 16:9, or exact pixel values. The part you keep has the same pixels as the original.',
    keywords: [
      'photo cropper',
      'crop picture',
      'cut image',
      'crop jpg',
      'crop png',
      'aspect ratio crop',
      'trim image',
    ],
    category: 'image-edit',
    icon: 'Crop',
    popular: true,
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp'],
    faqs: [
      {
        q: 'Does cropping reduce quality?',
        a: 'The part you keep does not change. A JPEG is compressed once more when you save it. At quality 90 or above you cannot see it.',
      },
      {
        q: 'How do I crop to an exact size?',
        a: 'Type the width and height in pixels. X and Y set the top left corner.',
      },
      {
        q: 'Can I crop without a mouse?',
        a: 'Yes. Press Tab to reach the crop box. The arrow keys move it one pixel, Shift moves it 20 pixels, and Alt resizes it.',
      },
      {
        q: 'What aspect ratio should I choose?',
        a: '1:1 for profile pictures, 16:9 for video thumbnails and slides, 9:16 for stories and Reels, 3:2 for photo prints, and 4:3 for many phone screenshots.',
      },
    ],
    related: ['resize-image', 'circle-crop-image', 'rotate-image', 'compress-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'compress-image',
    title: 'Compress Image',
    h1: 'Compress images',
    description:
      'Make image files smaller: compress JPG, PNG or WebP by quality or to a target size in KB. A slider compares the original and the result.',
    keywords: [
      'image compressor',
      'reduce image size',
      'compress jpeg',
      'compress png',
      'shrink photo',
      'optimize image',
      'compress image to 100kb',
      'reduce photo file size',
    ],
    category: 'image-edit',
    icon: 'Shrink',
    popular: true,
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
    faqs: [
      {
        q: 'How does "target file size" work?',
        a: 'The tool encodes your image up to ten times and keeps the highest quality that fits under your limit.',
      },
      {
        q: 'Why does the PNG barely shrink?',
        a: 'PNG is lossless and has no quality setting. For photos, choose JPEG or WebP, which is 80–95% smaller. For screenshots, PNG is already the right format.',
      },
      {
        q: 'What quality setting should I use?',
        a: '75–85 for photos on the web. Below 50, you see blocks around edges and bands in the sky.',
      },
      {
        q: 'Is WebP really smaller than JPEG?',
        a: 'Yes, usually 25–35% at the same visible quality, and every current browser supports it.',
      },
      {
        q: 'Are my photos uploaded anywhere?',
        a: 'No. The images are compressed in this browser tab.',
      },
    ],
    related: ['resize-image', 'jpg-to-webp', 'png-to-jpg', 'crop-image', 'remove-exif-data'],
    updated: '2026-12-28',
  },
  {
    slug: 'rotate-image',
    title: 'Rotate Image',
    h1: 'Rotate an image',
    description:
      'Rotate an image by 90°, 180° or any angle. Nothing is cut off, and you choose the color of the corners: transparent, white, black or your own.',
    keywords: [
      'rotate photo',
      'turn image',
      'straighten photo',
      'rotate jpg',
      'rotate png 90 degrees',
      'fix sideways photo',
      'tilt image',
    ],
    category: 'image-edit',
    icon: 'RotateCw',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp'],
    faqs: [
      {
        q: 'Why is my photo sideways?',
        a: 'Cameras save the photo as the sensor sees it and add a tag for the rotation. Some programs ignore the tag. Here, the rotation is saved in the pixels.',
      },
      {
        q: 'What happens to the corners at odd angles?',
        a: 'The image gets larger so nothing is cut off, and the corners get the background you choose. Transparent corners need PNG or WebP.',
      },
      {
        q: 'Does rotating by 90° lose quality?',
        a: 'No, at 90, 180 and 270 degrees. Other angles soften fine detail very slightly.',
      },
      {
        q: 'Can I straighten a crooked scan?',
        a: 'Yes. Type a value such as -1.4, then cut off the corners with the crop tool.',
      },
    ],
    related: ['flip-image', 'crop-image', 'resize-image', 'compress-image', 'image-metadata-viewer'],
    updated: '2026-12-28',
  },
  {
    slug: 'flip-image',
    title: 'Flip Image',
    h1: 'Flip an image',
    description:
      'Flip an image horizontally, vertically or both, and check the preview. Flip a whole batch with the same settings and download one ZIP.',
    keywords: [
      'mirror image',
      'flip photo',
      'reverse image',
      'flip horizontally',
      'flip vertically',
      'mirror selfie',
    ],
    category: 'image-edit',
    icon: 'FlipHorizontal',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp'],
    faqs: [
      {
        q: 'What is the difference between flipping and rotating?',
        a: 'Flipping mirrors the image, so text reads backward. Rotating turns it. A flip in both directions is the same as a 180° rotation.',
      },
      {
        q: 'Why does my selfie look wrong when flipped?',
        a: 'Most phones show the front camera mirrored and save the true picture. A flip gives back what you saw on screen, which looks strange to other people.',
      },
      {
        q: 'Is any quality lost?',
        a: 'The pixels only move. A JPEG is compressed once more when you save it. PNG has no loss.',
      },
      {
        q: 'Can I flip several images at once?',
        a: 'Yes. All files get the same flip. Download them one by one or as a ZIP.',
      },
    ],
    related: ['rotate-image', 'crop-image', 'grayscale-image', 'resize-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'grayscale-image',
    title: 'Grayscale Image',
    h1: 'Convert an image to grayscale',
    description:
      'Convert an image to grayscale, sepia or negative, and adjust brightness, contrast and saturation with a live preview. Works on whole batches.',
    keywords: [
      'black and white photo',
      'greyscale image',
      'sepia filter',
      'invert image colors',
      'desaturate photo',
      'photo filter',
      'brightness contrast',
    ],
    category: 'image-edit',
    icon: 'Contrast',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp'],
    faqs: [
      {
        q: 'How is the grayscale value calculated?',
        a: '0.2126 red + 0.7152 green + 0.0722 blue (Rec. 709). The weights match how the eye sees brightness.',
      },
      {
        q: 'In what order are the changes applied?',
        a: 'Brightness, contrast, saturation, grayscale, sepia, invert.',
      },
      {
        q: 'Does it work on transparent PNGs?',
        a: 'Yes. Transparent areas stay transparent in a PNG or WebP.',
      },
      {
        q: 'Can I apply one look to many photos?',
        a: 'Yes. Set the sliders on the first image, then apply them to all and download a ZIP.',
      },
    ],
    related: ['compress-image', 'watermark-image', 'flip-image', 'crop-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'watermark-image',
    title: 'Watermark Image',
    h1: 'Add a watermark to images',
    description:
      'Watermark images with text or a logo. Set the position, opacity, size, rotation and tiling, and apply the same watermark to a whole batch.',
    keywords: [
      'add watermark',
      'photo watermark',
      'copyright image',
      'logo on photo',
      'batch watermark',
      'text on image',
      'tiled watermark',
    ],
    category: 'image-edit',
    icon: 'Stamp',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp'],
    faqs: [
      {
        q: 'Which works better, text or a logo?',
        a: 'Text is quick and stays sharp at any size. A transparent PNG logo suits a brand. You can tile both across the photo.',
      },
      {
        q: 'How do I stop the watermark being cropped off?',
        a: 'Turn on tiling. The mark then repeats across the whole photo. An opacity of 15–25% keeps the photo visible.',
      },
      {
        q: 'Does the watermark scale with the image?',
        a: 'Yes. Sizes are percentages of the image width, so a 6000 px photo and an 800 px thumbnail get the same mark.',
      },
      {
        q: 'Can the watermark be removed later?',
        a: 'Not by you, because it is part of the picture. Keep your originals.',
      },
    ],
    related: ['resize-image', 'compress-image', 'crop-image', 'grayscale-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'remove-exif-data',
    title: 'Remove EXIF Data',
    h1: 'Remove EXIF and metadata from images',
    description:
      'Remove EXIF data, GPS location, IPTC and XMP from photos before you share them. See what each file holds, clean it, and check the result.',
    keywords: [
      'strip exif',
      'remove metadata from photo',
      'delete gps from image',
      'clear photo location',
      'exif remover',
      'anonymize image',
      'privacy photo',
    ],
    category: 'image-edit',
    icon: 'ShieldCheck',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff', 'heic'],
    faqs: [
      {
        q: 'What is removed?',
        a: 'All metadata: camera, lens, serial numbers, GPS position, captions, credits, color profiles and embedded thumbnails. Only the pixels stay.',
      },
      {
        q: 'How do I know that it worked?',
        a: 'The tool reads each cleaned file again and shows the number of tags. "Verified clean" means zero.',
      },
      {
        q: 'Why does GPS in a photo matter?',
        a: 'It shows where the photo was taken to within a few meters, for example your home. Most social networks remove it, but email, cloud links and files sent as a document keep it.',
      },
      {
        q: 'Does stripping metadata reduce image quality?',
        a: 'A JPEG is compressed again at quality 95, and you cannot see the loss. PNG output is identical and larger.',
      },
      {
        q: 'Is the file uploaded to check it?',
        a: 'No. The file is read and cleaned in this browser tab.',
      },
    ],
    related: ['image-metadata-viewer', 'compress-image', 'resize-image', 'crop-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'image-metadata-viewer',
    title: 'Image Metadata Viewer',
    h1: 'View image EXIF and metadata',
    description:
      'View the EXIF, IPTC, XMP and GPS data of a photo: camera, lens, exposure, dates and coordinates in readable groups, with a JSON export.',
    keywords: [
      'exif viewer',
      'photo metadata',
      'check image exif',
      'read exif online',
      'camera settings from photo',
      'gps from photo',
      'iptc xmp viewer',
    ],
    category: 'image-edit',
    icon: 'ScanEye',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff', 'heic'],
    faqs: [
      {
        q: 'Which metadata can it read?',
        a: 'EXIF with GPS, IPTC, XMP, JFIF, PNG headers and color profiles. You can also copy or download everything as JSON.',
      },
      {
        q: 'Why does my image show no metadata?',
        a: 'Screenshots, images from design programs and photos from Facebook, Instagram, WhatsApp or X usually have none. Use the original file from the camera or phone.',
      },
      {
        q: 'What do the exposure values mean?',
        a: '1/250 s means that the shutter was open for four milliseconds. A smaller f-number means a wider opening and a blurrier background.',
      },
      {
        q: 'Can I get the GPS position out?',
        a: 'Yes. Copy the coordinates in decimal degrees or in degrees, minutes and seconds, and paste them into a maps app.',
      },
    ],
    related: ['remove-exif-data', 'compress-image', 'resize-image', 'crop-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'circle-crop-image',
    title: 'Circle Crop Image',
    h1: 'Crop an image into a circle',
    description:
      'Crop an image into a round or rounded-square avatar with a transparent PNG background. Add a border and set the output size.',
    keywords: [
      'round profile picture',
      'circular crop',
      'avatar maker',
      'circle photo',
      'rounded corners image',
      'profile picture cropper',
      'transparent png avatar',
    ],
    category: 'image-edit',
    icon: 'CircleUser',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp'],
    faqs: [
      {
        q: 'Will the corners really be transparent?',
        a: 'Yes, with PNG or WebP. JPEG has no transparency, so choose a solid background for it.',
      },
      {
        q: 'What size should a profile picture be?',
        a: '512 × 512 suits almost every site.',
      },
      {
        q: 'How do I choose which part of the photo is inside the circle?',
        a: 'Drag the preview to move the photo and use the zoom slider. The position sliders also work with the keyboard.',
      },
      {
        q: 'Can I add a ring around the avatar?',
        a: 'Yes. Its width is a percentage of the output size, so it looks the same at 128 px and 1024 px.',
      },
    ],
    related: ['crop-image', 'resize-image', 'compress-image', 'favicon-generator'],
    updated: '2026-12-28',
  },
]
