import ImageConverter from './_Converter'

export default function AvifToJpg() {
  return (
    <ImageConverter
      accept=".avif,image/avif"
      fixedTarget="jpeg"
      defaultQuality={88}
      dropTitle="Drop AVIF files here"
      dropHint="or click to browse. This works even if your browser cannot show AVIF."
      zipName="avif-to-jpg"
    />
  )
}
