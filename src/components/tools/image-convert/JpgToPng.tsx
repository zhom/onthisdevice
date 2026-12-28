import ImageConverter from './_Converter'

export default function JpgToPng() {
  return (
    <ImageConverter
      accept=".jpg,.jpeg,.jfif,.pjpeg,image/jpeg"
      fixedTarget="png"
      dropTitle="Drop JPG files here"
      zipName="jpg-to-png"
    />
  )
}
