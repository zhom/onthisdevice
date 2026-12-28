/** Writes a PowerPoint file (.pptx, Office Open XML) from pages that have a picture and text blocks. */
import { escapeXml, stripInvalidXmlChars } from '@/components/tools/pdf-convert/docx'
import { writeZip, type ZipInput } from '../archive/zip-write'
import type { TextBlock, TextRun } from './text'

export interface SlidePage {
  /** Page size in points. */
  width: number
  height: number
  /** Picture of the whole page, or null when the page is one flat color. */
  image: { blob: Blob; type: 'png' | 'jpeg' } | null
  /** Color of the page behind everything, as #rrggbb. */
  background: string
  blocks: TextBlock[]
}

const EMU = 12_700
const emu = (points: number): number => Math.round(points * EMU)
/** PowerPoint takes slides of 1 to 56 inches. */
const MIN_SIDE = 72
const MAX_SIDE = 56 * 72

/** Share of the letter size below the baseline, close to Arial, Times and Calibri. */
const DESCENT = 0.21

const DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const GROUP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'

const xml = (s: string): string => escapeXml(stripInvalidXmlChars(s))
const hex = (color: string): string => (/^#[0-9a-f]{6}$/i.test(color) ? color.slice(1).toUpperCase() : '000000')

function runXml(run: TextRun, scale: number): string {
  const size = Math.max(100, Math.min(400_000, Math.round(run.size * scale * 100)))
  const color = `<a:srgbClr val="${hex(run.color)}">${run.hidden ? '<a:alpha val="0"/>' : ''}</a:srgbClr>`
  const font = xml(run.font.family)
  return `<a:r><a:rPr lang="en-US" sz="${size}"${run.font.bold ? ' b="1"' : ''}${run.font.italic ? ' i="1"' : ''} dirty="0"><a:solidFill>${color}</a:solidFill><a:latin typeface="${font}"/><a:ea typeface="${font}"/><a:cs typeface="${font}"/></a:rPr><a:t>${xml(run.text)}</a:t></a:r>`
}

interface Fit {
  scale: number
  dx: number
  dy: number
}

function blockXml(block: TextBlock, id: number, fit: Fit): string {
  const first = block.lines[0]
  const { scale } = fit
  const pitch = block.pitch * scale
  const size = first.size * scale
  const width = Math.max(...block.lines.map((l) => l.width)) * scale
  const height = pitch * block.lines.length
  // With an exact line height, the first baseline is one line height minus the descent below the top.
  const rise = pitch - DESCENT * size
  const a = (first.angle * Math.PI) / 180
  const x = first.x * scale + fit.dx
  const y = first.y * scale + fit.dy
  // The box turns around its center, so the center goes to the turned position.
  const cu = width / 2
  const cv = height / 2 - rise
  const cx = x + cu * Math.cos(a) - cv * Math.sin(a)
  const cy = y + cu * Math.sin(a) + cv * Math.cos(a)
  const rtl = first.runs[0].rtl
  const rotation = Math.round((((first.angle % 360) + 360) % 360) * 60_000)
  const paragraph = `<a:pPr${rtl ? ' algn="r" rtl="1"' : ''}><a:lnSpc><a:spcPts val="${Math.max(100, Math.min(158_400, Math.round(pitch * 100)))}"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:buNone/></a:pPr>`
  const text = block.lines.map((l) => l.runs.map((r) => runXml(r, scale)).join('')).join('<a:br/>')
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr><a:xfrm${rotation ? ` rot="${rotation}"` : ''}><a:off x="${emu(cx - width / 2)}" y="${emu(cy - height / 2)}"/><a:ext cx="${Math.max(1, emu(width))}" cy="${Math.max(1, emu(height))}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>` +
    `<p:txBody><a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:noAutofit/></a:bodyPr><a:lstStyle/><a:p>${paragraph}${text}</a:p></p:txBody></p:sp>`
  )
}

function slideXml(page: SlidePage, slide: { width: number; height: number }): string {
  const scale = Math.min(slide.width / page.width, slide.height / page.height)
  const fit: Fit = { scale, dx: (slide.width - page.width * scale) / 2, dy: (slide.height - page.height * scale) / 2 }
  const picture = page.image
    ? `<p:pic><p:nvPicPr><p:cNvPr id="2" name="Page picture" descr=""/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${emu(fit.dx)}" y="${emu(fit.dy)}"/><a:ext cx="${emu(page.width * scale)}" cy="${emu(page.height * scale)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`
    : ''
  return `${DECL}<p:sld ${NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="${hex(page.background)}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${GROUP}${picture}${page.blocks.map((b, i) => blockXml(b, i + 3, fit)).join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`
}

const rels = (items: [id: string, type: string, target: string][]): string =>
  `${DECL}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items.map(([id, type, target]) => `<Relationship Id="${id}" Type="${type}" Target="${target}"/>`).join('')}</Relationships>`

const color = (name: string, value: string): string => `<a:${name}><a:srgbClr val="${value}"/></a:${name}>`
const LINE = '<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>'
const FILL = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'
const EFFECT = '<a:effectStyle><a:effectLst/></a:effectStyle>'
const THEME =
  `${DECL}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Plain"><a:themeElements><a:clrScheme name="Plain">${color('dk1', '000000')}${color('lt1', 'FFFFFF')}${color('dk2', '333333')}${color('lt2', 'EEEEEE')}${color('accent1', '4472C4')}${color('accent2', 'ED7D31')}${color('accent3', 'A5A5A5')}${color('accent4', 'FFC000')}${color('accent5', '5B9BD5')}${color('accent6', '70AD47')}${color('hlink', '0563C1')}${color('folHlink', '954F72')}</a:clrScheme>` +
  `<a:fontScheme name="Plain"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>` +
  `<a:fmtScheme name="Plain"><a:fillStyleLst>${FILL.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${LINE.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${EFFECT.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${FILL.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`

export function slideSize(page: { width: number; height: number }): { width: number; height: number } {
  const long = Math.max(page.width, page.height)
  const short = Math.min(page.width, page.height)
  const scale = long > MAX_SIDE ? MAX_SIDE / long : short < MIN_SIDE ? MIN_SIDE / short : 1
  const clamp = (n: number) => Math.min(MAX_SIDE, Math.max(MIN_SIDE, n * scale))
  return { width: clamp(page.width), height: clamp(page.height) }
}

export async function writePptx(pages: readonly SlidePage[], title: string): Promise<Blob> {
  const slide = slideSize(pages[0])
  const now = new Date()
  const parts: [string, string | Blob][] = []
  const kinds = new Set(pages.flatMap((p) => (p.image ? [p.image.type] : [])))
  const override = (part: string, type: string) => `<Override PartName="${part}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`
  parts.push([
    '[Content_Types].xml',
    `${DECL}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[...kinds].map((k) => `<Default Extension="${k}" ContentType="image/${k}"/>`).join('')}` +
      override('/ppt/presentation.xml', 'presentationml.presentation.main') +
      override('/ppt/slideMasters/slideMaster1.xml', 'presentationml.slideMaster') +
      override('/ppt/slideLayouts/slideLayout1.xml', 'presentationml.slideLayout') +
      override('/ppt/theme/theme1.xml', 'theme') +
      override('/docProps/app.xml', 'extended-properties') +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      pages.map((_, i) => override(`/ppt/slides/slide${i + 1}.xml`, 'presentationml.slide')).join('') +
      '</Types>',
  ])
  parts.push([
    '_rels/.rels',
    rels([
      ['rId1', `${REL}/officeDocument`, 'ppt/presentation.xml'],
      ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'],
      ['rId3', `${REL}/extended-properties`, 'docProps/app.xml'],
    ]),
  ])
  const stamp = now.toISOString().replace(/\.\d+Z$/, 'Z')
  parts.push(['docProps/core.xml', `${DECL}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xml(title)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${stamp}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${stamp}</dcterms:modified></cp:coreProperties>`])
  parts.push(['docProps/app.xml', `${DECL}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>onthisdevice.com</Application><Slides>${pages.length}</Slides></Properties>`])
  parts.push([
    'ppt/presentation.xml',
    `${DECL}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${pages.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join('')}</p:sldIdLst><p:sldSz cx="${emu(slide.width)}" cy="${emu(slide.height)}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
  ])
  parts.push([
    'ppt/_rels/presentation.xml.rels',
    rels([['rId1', `${REL}/slideMaster`, 'slideMasters/slideMaster1.xml'], ['rId2', `${REL}/theme`, 'theme/theme1.xml'], ...pages.map((_, i): [string, string, string] => [`rId${i + 3}`, `${REL}/slide`, `slides/slide${i + 1}.xml`])]),
  ])
  parts.push(['ppt/theme/theme1.xml', THEME])
  parts.push([
    'ppt/slideMasters/slideMaster1.xml',
    `${DECL}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${GROUP}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`,
  ])
  parts.push(['ppt/slideMasters/_rels/slideMaster1.xml.rels', rels([['rId1', `${REL}/slideLayout`, '../slideLayouts/slideLayout1.xml'], ['rId2', `${REL}/theme`, '../theme/theme1.xml']])])
  parts.push(['ppt/slideLayouts/slideLayout1.xml', `${DECL}<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${GROUP}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`])
  parts.push(['ppt/slideLayouts/_rels/slideLayout1.xml.rels', rels([['rId1', `${REL}/slideMaster`, '../slideMasters/slideMaster1.xml']])])
  pages.forEach((page, i) => {
    const n = i + 1
    parts.push([`ppt/slides/slide${n}.xml`, slideXml(page, slide)])
    parts.push([`ppt/slides/_rels/slide${n}.xml.rels`, rels([['rId1', `${REL}/slideLayout`, '../slideLayouts/slideLayout1.xml'], ...(page.image ? [['rId2', `${REL}/image`, `../media/image${n}.${page.image.type}`] as [string, string, string]] : [])])])
    if (page.image) parts.push([`ppt/media/image${n}.${page.image.type}`, page.image.blob])
  })
  const inputs: ZipInput[] = parts.map(([path, body]) => ({ path, file: typeof body === 'string' ? new Blob([body]) : body, modified: now.getTime() }))
  const zip = await writeZip(inputs, 6)
  return new Blob([zip], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' })
}
