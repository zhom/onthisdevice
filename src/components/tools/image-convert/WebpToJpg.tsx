import ImageConverter from './_Converter'

export default function WebpToJpg() {
  return (
    <ImageConverter
      accept=".webp,image/webp"
      fixedTarget="jpeg"
      defaultQuality={85}
      dropTitle="Drop WebP files here"
      dropHint="Transparent areas get the background color you pick."
      zipName="webp-to-jpg"
    />
  )
}
