import ImageConverter from './_Converter'

export default function JpgToWebp() {
  return (
    <ImageConverter
      accept=".jpg,.jpeg,.jfif,.pjpeg,image/jpeg"
      fixedTarget="webp"
      defaultQuality={80}
      dropTitle="Drop JPG files here"
      zipName="jpg-to-webp"
    />
  )
}
