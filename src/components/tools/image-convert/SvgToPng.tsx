import ImageConverter from './_Converter'

export default function SvgToPng() {
  return (
    <ImageConverter
      accept=".svg,image/svg+xml"
      fixedTarget="png"
      svgControls
      dropTitle="Drop SVG files here"
      dropHint="or click to browse. Choose the size below."
      zipName="svg-to-png"
    />
  )
}
