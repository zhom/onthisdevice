import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'qr-code-generator',
    title: 'QR Code Generator',
    h1: 'QR code generator with logo, colors and SVG export',
    description:
      'QR code generator for links, text and phone numbers. Set the size, colors, quiet zone and error correction, add a logo, and save as PNG or SVG.',
    keywords: [
      'qr code maker',
      'free qr code generator',
      'qr code with logo',
      'custom qr code',
      'qr code svg',
      'url to qr code',
      'high resolution qr code',
      'qr code no expiry',
    ],
    category: 'generators',
    icon: 'QrCode',
    popular: true,
    faqs: [
      {
        q: 'Do these QR codes expire?',
        a: 'No. The code holds the text you typed, with no redirect service or tracking link in between, so it works as long as your link works.',
      },
      {
        q: 'How much text fits in a QR code?',
        a: 'Up to 4,296 alphanumeric or 2,953 binary characters, but a code with a lot of text is hard to scan. Keep URLs under about 300 characters.',
      },
      {
        q: 'Will adding a logo break the code?',
        a: 'Not at level H with a logo up to about 28% of the width, because level H can repair about 30% of the code. The tool warns you when the logo is too large. Test the printed code with a phone.',
      },
      {
        q: 'Why does my code stop working when I invert the colors?',
        a: 'Most scanners expect dark modules on a light background. Many Android cameras cannot read a light code on a dark background. Keep a contrast ratio of at least 4:1. The tool shows the ratio.',
      },
      {
        q: 'What size should I print it at?',
        a: 'At least a tenth of the scanning distance: 3 cm for 30 cm, 10 cm for one meter. Export the SVG for print so the edges stay sharp.',
      },
    ],
    related: ['wifi-qr-code-generator', 'vcard-qr-code-generator', 'barcode-generator', 'svg-to-png', 'favicon-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'wifi-qr-code-generator',
    title: 'WiFi QR Code Generator',
    h1: 'Wi-Fi QR code generator',
    description:
      'Make a WiFi QR code from your network name and password, so guests scan it to join. Supports WPA, WPA2, WPA3, WEP, open and hidden networks.',
    keywords: [
      'wifi qr code',
      'wifi password qr code',
      'guest wifi qr',
      'wpa3 qr code',
      'hidden network qr code',
      'wifi card printable',
      'scan to connect wifi',
    ],
    category: 'generators',
    icon: 'Wifi',
    faqs: [
      {
        q: 'Which phones can join a network from a QR code?',
        a: 'Every iPhone since iOS 11 and every Android phone since Android 10, with the built-in camera. Older Android phones need a QR app. Windows and macOS cannot join from a QR code.',
      },
      {
        q: 'Is my password safe here?',
        a: 'The password goes only into the QR image. Anyone who can photograph the image can join your network, so treat a printed copy like the password itself.',
      },
      {
        q: 'What is the difference between WPA/WPA2 and WPA3?',
        a: 'WPA3 is newer and needs its own code type. Most WPA3 routers also accept WPA2 devices. In that case, choose WPA/WPA2, because every phone understands it.',
      },
      {
        q: 'Why does the code fail on a hidden network?',
        a: 'The hidden switch must be on, so that the phone searches for the network. Turn it on only if the router hides its name, because some Android phones refuse to connect if it is wrong.',
      },
      {
        q: 'Do special characters in the password work?',
        a: 'Yes. The characters that the format reserves (backslash, semicolon, comma, colon and double quote) are escaped for you.',
      },
    ],
    related: ['qr-code-generator', 'vcard-qr-code-generator', 'password-generator', 'passphrase-generator', 'barcode-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'vcard-qr-code-generator',
    title: 'vCard QR Code Generator',
    h1: 'vCard QR code generator for business cards',
    description:
      'Make a vCard QR code that saves your name, phone, email, company and address to a phone in one scan. Uses vCard 3.0, with a .vcf download.',
    keywords: [
      'vcard qr code',
      'contact qr code',
      'business card qr code',
      'digital business card',
      'meCard generator',
      'vcf qr code',
      'save contact qr',
    ],
    category: 'generators',
    icon: 'Contact',
    faqs: [
      {
        q: 'Which vCard version does this produce?',
        a: 'vCard 3.0, which iOS, Android, Outlook and Google Contacts read. Phone cameras read vCard 4.0 less reliably.',
      },
      {
        q: 'Why is my QR code so dense?',
        a: 'Every field you fill in adds to the code. Leave out the address and the note, use one phone number, and keep the correction level at L or M.',
      },
      {
        q: 'Should I use a vCard code or a link to a contact page?',
        a: 'A vCard works offline and saves the contact in one tap, so it is good for a printed card. A link is better if the details change often.',
      },
      {
        q: 'What happens to accented characters and emoji?',
        a: 'Modern phones show them correctly. Some very old contact apps do not, so test before a print run.',
      },
    ],
    related: ['qr-code-generator', 'wifi-qr-code-generator', 'barcode-generator', 'signature-generator', 'meta-tag-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'barcode-generator',
    title: 'Barcode Generator',
    h1: 'Barcode generator: Code 128, EAN, UPC, ITF and more',
    description:
      'Generate Code 128, Code 39, EAN-13, EAN-8, UPC-A, ITF-14, MSI, Pharmacode and Codabar barcodes with check digits, print sizing and PNG or SVG export.',
    keywords: [
      'code 128 generator',
      'ean 13 generator',
      'upc barcode generator',
      'itf 14 barcode',
      'codabar generator',
      'barcode svg',
      'check digit calculator',
      'free barcode maker',
    ],
    category: 'generators',
    icon: 'Barcode',
    faqs: [
      {
        q: 'Which barcode type should I use?',
        a: 'Code 128 for anything internal. EAN-13 or UPC-A if you have a GS1 company prefix for retail. ITF-14 is for outer cases, Codabar for blood banks and libraries, and Pharmacode for medicine cartons.',
      },
      {
        q: 'Does it calculate check digits?',
        a: 'Yes. Enter 12 digits for EAN-13, 11 for UPC-A, 7 for EAN-8 or 13 for ITF-14. If you paste the full number, the tool verifies the check digit and shows the correct one when it is wrong.',
      },
      {
        q: 'Can I sell products with a barcode I made here?',
        a: 'Only with a number that GS1 issued to you. An invented EAN or UPC number can belong to another company, and most retailers check it.',
      },
      {
        q: 'What resolution do I need for printing?',
        a: 'For retail, the narrowest bar must be at least 0.264 mm. Use the SVG, or the 4× PNG at 300 dpi or more. Do not scale up a small PNG, because its bar edges blur.',
      },
      {
        q: 'Why will my red barcode not scan?',
        a: 'Laser scanners read in red light, so red, orange and pink bars look white to them. Use black or very dark blue bars on a light background.',
      },
    ],
    related: ['qr-code-generator', 'vcard-qr-code-generator', 'wifi-qr-code-generator', 'placeholder-image-generator', 'number-base-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'favicon-generator',
    title: 'Favicon Generator',
    h1: 'Favicon generator: full icon pack from one image',
    description:
      'Favicon generator: drop one logo and get every favicon size, a multi-size .ico, apple-touch-icon, site.webmanifest and the HTML snippet in a ZIP.',
    keywords: [
      'favicon ico generator',
      'apple touch icon',
      'site webmanifest generator',
      'png to ico',
      'favicon package',
      'android chrome icons',
      'favicon 16x16 32x32',
    ],
    category: 'generators',
    icon: 'AppWindow',
    accepts: ['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif'],
    faqs: [
      {
        q: 'What size should my source image be?',
        a: 'Square and at least 512 × 512 pixels, or an SVG. A small image that is scaled up looks soft.',
      },
      {
        q: 'Do I still need favicon.ico?',
        a: 'Yes, as a fallback. Browsers request /favicon.ico when no link tag matches, and some feed readers still use it.',
      },
      {
        q: 'What is in the .ico file?',
        a: 'PNG images at 16, 32 and 48 pixels. Every browser and every supported Windows version reads this form.',
      },
      {
        q: 'Why does my icon look wrong on an iPhone home screen?',
        a: 'iOS shows transparency as black and rounds the corners itself. Turn on the background option, choose a solid color and leave the corner radius at zero.',
      },
      {
        q: 'Where do the files go?',
        a: 'Put them in the root of your site, next to index.html, and the HTML snippet in the head of every page. If you use a subfolder, change the paths.',
      },
    ],
    related: ['png-to-jpg', 'resize-image', 'svg-to-png', 'placeholder-image-generator', 'meta-tag-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'placeholder-image-generator',
    title: 'Placeholder Image Generator',
    h1: 'Placeholder image generator',
    description:
      'Placeholder image generator for any size, with your own colors, label and grid. Export PNG, WebP or SVG, or copy a data URI to paste into markup.',
    keywords: [
      'dummy image generator',
      'placeholder png',
      'placeholder svg',
      'mockup image',
      'data uri image',
      'og image size',
      'lorem picsum alternative',
    ],
    category: 'generators',
    icon: 'Frame',
    faqs: [
      {
        q: 'Why not use an online placeholder service?',
        a: 'Each image from such a service is a request to another server. It slows your page, shows that server which page you are building, and breaks when the service is down.',
      },
      {
        q: 'When should I use SVG and not PNG?',
        a: 'For most placeholders. The SVG is a few hundred bytes and sharp at any size. Use PNG or WebP for email templates and tools that do not show SVG.',
      },
      {
        q: 'What size should a social share image be?',
        a: '1200 × 630 pixels. Facebook, LinkedIn, Slack and X all show about this 1.91:1 shape. The presets also have common ad and thumbnail sizes.',
      },
      {
        q: 'Is a data URI a good idea in production?',
        a: 'Only for very small images. A data URI is about a third larger than the file and cannot be cached separately. Above about 30 KB, link to a file.',
      },
    ],
    related: ['favicon-generator', 'resize-image', 'image-converter', 'css-gradient-generator', 'meta-tag-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'css-gradient-generator',
    title: 'CSS Gradient Generator',
    h1: 'CSS gradient generator: linear, radial and conic',
    description:
      'CSS gradient generator for linear, radial and conic gradients, with draggable color stops, an angle dial and presets. Copy the CSS or Tailwind value.',
    keywords: [
      'css gradient maker',
      'linear gradient generator',
      'radial gradient css',
      'conic gradient',
      'gradient background css',
      'webkit gradient fallback',
      'tailwind gradient',
    ],
    category: 'generators',
    icon: 'Blend',
    faqs: [
      {
        q: 'Which way does a CSS gradient angle point?',
        a: '0deg points to the top of the box and the angle increases clockwise, so 90deg runs left to right and 180deg runs top to bottom. The old -webkit- syntax counts in another way, so the prefixed line has a different number.',
      },
      {
        q: 'Do I still need the -webkit- prefix?',
        a: 'No current browser needs it. The prefixed line is a fallback for old Android WebViews, and the flat color on the first line is for anything that cannot show a gradient.',
      },
      {
        q: 'Why is my gradient gray in the middle?',
        a: 'In sRGB, the path between two opposite hues passes through gray. Choose hues that are closer, add a middle stop, or use OKLCH interpolation.',
      },
      {
        q: 'How do I use this in Tailwind?',
        a: 'Paste the value shown under the CSS. Tailwind accepts a full gradient inside bg-[...] if spaces are written as underscores.',
      },
      {
        q: 'What is a conic gradient for?',
        a: 'For pie charts, progress rings and color wheels. It sweeps the color around a center point.',
      },
    ],
    related: ['box-shadow-generator', 'color-palette-generator', 'border-radius-generator', 'cubic-bezier-generator', 'color-converter', 'placeholder-image-generator', 'meta-tag-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'box-shadow-generator',
    title: 'Box Shadow Generator',
    h1: 'CSS box-shadow generator',
    description:
      'Stack multiple box-shadow layers with live x, y, blur, spread, color and inset controls, preview them on a real card, and copy the CSS or Tailwind class.',
    keywords: [
      'css box shadow',
      'multiple box shadows',
      'inset shadow css',
      'tailwind shadow class',
      'material elevation css',
      'drop shadow generator',
      'neumorphism shadow',
    ],
    category: 'generators',
    icon: 'Layers',
    faqs: [
      {
        q: 'Why use more than one shadow layer?',
        a: 'A real object has a small dark shadow directly below it and a wide, faint one around it. One layer can show only one of these. Material and Tailwind also use at least two.',
      },
      {
        q: 'What does spread do?',
        a: 'It makes the shadow larger or smaller before the blur. With a negative spread, the shadow shows only at the bottom, as in Tailwind’s md and lg shadows.',
      },
      {
        q: 'Should the shadow be black?',
        a: 'Usually not, because black at low opacity makes the background look gray. Use a very dark version of the background color, such as dark navy on a blue-gray page.',
      },
      {
        q: 'Is box-shadow slow?',
        a: 'Not when it is static. An animated shadow is repainted on every frame. For a hover effect, animate the opacity of a pseudo-element that already has the larger shadow.',
      },
      {
        q: 'What is the difference between box-shadow and drop-shadow?',
        a: 'box-shadow follows the box, so a transparent PNG gets a rectangular shadow. filter: drop-shadow() follows the visible shape, which is better for logos and icons.',
      },
    ],
    related: ['css-gradient-generator', 'color-palette-generator', 'border-radius-generator', 'clip-path-generator', 'color-converter', 'placeholder-image-generator', 'meta-tag-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'color-palette-generator',
    title: 'Color Palette Generator',
    h1: 'Color palette generator with contrast checking',
    description:
      'Color palette generator that builds complementary, analogous, triadic and other palettes from a base color, with shade scales and WCAG contrast pairs.',
    keywords: [
      'color scheme generator',
      'complementary colors',
      'analogous palette',
      'triadic color scheme',
      'tailwind color palette',
      'wcag contrast checker',
      'brand color palette',
      'shade and tint generator',
    ],
    category: 'generators',
    icon: 'Palette',
    popular: true,
    faqs: [
      {
        q: 'Which harmony should I start from?',
        a: 'Analogous or monochromatic for a calm result. Complementary when one color must stand out, such as a button. Triadic and tetradic are harder to use: mute all but one of the hues.',
      },
      {
        q: 'What does the contrast table measure?',
        a: 'The WCAG 2.1 contrast ratio between two colors, from 1:1 to 21:1. Body text needs 4.5:1. Text above 24 px, or bold above 19 px, needs 3:1, and so do icons and focus rings.',
      },
      {
        q: 'Why does the palette change when I press regenerate?',
        a: 'Unlocked swatches get a new random base hue and a small random variation. Lock the swatches you want to keep.',
      },
      {
        q: 'How is the shade scale calculated?',
        a: 'Each step keeps the hue and saturation and moves to a fixed lightness, from 96% for step 50 down to 15% for step 900.',
      },
      {
        q: 'Which export formats are there?',
        a: 'CSS custom properties, a Tailwind color object for v3 and v4, and JSON with the hex, RGB, HSL and contrast values.',
      },
    ],
    related: ['color-converter', 'css-gradient-generator', 'color-contrast-checker', 'color-shades-generator', 'box-shadow-generator', 'placeholder-image-generator', 'favicon-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'meta-tag-generator',
    title: 'Meta Tag Generator',
    h1: 'Meta tag generator with Google and social previews',
    description:
      'Meta tag generator for title, description, canonical, robots, Open Graph and Twitter tags, with search and social previews and pixel-width warnings.',
    keywords: [
      'open graph generator',
      'twitter card generator',
      'seo meta tags',
      'meta description length',
      'serp preview tool',
      'canonical tag generator',
      'robots meta tag',
      'og image tags',
    ],
    category: 'generators',
    icon: 'Tags',
    faqs: [
      {
        q: 'How long should a title and description be?',
        a: 'About 600 px for a desktop title and 920 px for a description, which is near 60 and 155 characters. Google cuts by width, so this tool measures the width of your text.',
      },
      {
        q: 'Does Google use my meta description as the snippet?',
        a: 'Not always. Google shows other text from the page when it matches the search better.',
      },
      {
        q: 'Do I need both Open Graph and Twitter tags?',
        a: 'Open Graph is enough for Facebook, LinkedIn, Slack, Discord and WhatsApp, and X falls back to it. Add the twitter: tags for the large-image layout or for the site and creator names.',
      },
      {
        q: 'What size should the share image be?',
        a: '1200 × 630 pixels, under 5 MB, at an absolute HTTPS URL. Add og:image:alt for screen readers.',
      },
      {
        q: 'Are meta keywords worth adding?',
        a: 'No. Google has ignored the keywords tag since 2009, so this generator leaves it out.',
      },
    ],
    related: ['favicon-generator', 'placeholder-image-generator', 'slug-generator', 'html-entity-encoder', 'color-palette-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'signature-generator',
    title: 'Signature Generator',
    h1: 'Draw your signature and download it with a transparent background',
    description:
      'Signature generator: draw your signature with a mouse, finger or stylus, then download a transparent PNG or an SVG. Stylus pressure sets the line width.',
    keywords: [
      'draw signature online',
      'transparent signature png',
      'signature svg',
      'electronic signature maker',
      'handwritten signature generator',
      'signature for pdf',
      'e sign image',
    ],
    category: 'generators',
    icon: 'Signature',
    faqs: [
      {
        q: 'Is a signature drawn here legally binding?',
        a: 'An image of a signature is not, by itself, a legally binding e-signature. Under eIDAS in the EU and the ESIGN Act in the US, what matters is intent, consent and an audit trail. For informal documents an image is normally accepted. For important contracts, use a service that records that evidence.',
      },
      {
        q: 'Is my signature stored?',
        a: 'No. The strokes exist only in this tab, and they are gone when you close it.',
      },
      {
        q: 'Should I use PNG or SVG?',
        a: 'Use the PNG for PDF forms, Word documents and email. Use the SVG on a web page, where it stays sharp at any size.',
      },
      {
        q: 'Why does the stroke get thinner when I move quickly?',
        a: 'Real ink does the same, so the tool changes the width with the drawing speed. With a stylus that reports pressure, the width follows the pressure. You can turn this off in the pen panel.',
      },
      {
        q: 'How do I add this to a PDF?',
        a: 'Download the transparent PNG and place it over the signature line with the Sign PDF tool or another PDF editor.',
      },
    ],
    related: ['vcard-qr-code-generator', 'watermark-pdf', 'merge-pdf', 'png-to-jpg', 'favicon-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'random-number-generator',
    title: 'Random Number Generator',
    h1: 'Random number generator',
    description:
      'Random number generator for any range, with or without repeats, as whole numbers or decimals. Has dice and coin modes and uses crypto.getRandomValues.',
    keywords: [
      'random number picker',
      'number generator 1-100',
      'lottery number generator',
      'random integer',
      'no repeat random numbers',
      'dice roller',
      'coin flip',
      'crypto random',
    ],
    category: 'generators',
    icon: 'Dices',
    popular: true,
    faqs: [
      {
        q: 'Is this random?',
        a: 'The numbers come from crypto.getRandomValues, the secure generator that browsers use for encryption keys. Unlike Math.random(), its output cannot be predicted.',
      },
      {
        q: 'Is every number equally likely?',
        a: 'Yes. The tool discards and redraws random values that would make some numbers more likely than others.',
      },
      {
        q: 'What does “no repeats” do?',
        a: 'Each number can come up only once, like raffle tickets drawn from a hat. With repeats allowed, every draw is independent, as with dice.',
      },
      {
        q: 'Can I use this for a prize draw?',
        a: 'Yes. Record the range, the count and the winning numbers, and make a screen recording of the draw. Check the rules that apply to prize draws in your country.',
      },
      {
        q: 'Can I get the numbers back later?',
        a: 'No. The page does not save them, so copy or download what you need to keep.',
      },
    ],
    related: ['dice-roller', 'coin-flip', 'random-picker', 'password-generator', 'uuid-generator'],
    updated: '2026-11-01',
  },
]
