import ImageConverter from './_Converter'

export default function PngToJpg() {
  return (
    <ImageConverter
      accept=".png,image/png"
      fixedTarget="jpeg"
      defaultQuality={85}
      dropTitle="Drop PNG files here"
      zipName="png-to-jpg"
    />
  )
}
