import ImageConverter from './_Converter'

export default function AvifToPng() {
  return (
    <ImageConverter
      accept=".avif,image/avif"
      fixedTarget="png"
      dropTitle="Drop AVIF files here"
      dropHint="or click to browse"
      zipName="avif-to-png"
    />
  )
}
