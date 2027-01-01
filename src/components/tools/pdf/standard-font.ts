/** The fonts that every PDF reader has, by family and weight. */
import type { StandardFonts } from 'pdf-lib'

export type FontId = 'Helvetica' | 'Times' | 'Courier'

export function standardFont(fonts: typeof StandardFonts, family: FontId, bold: boolean): StandardFonts {
  if (family === 'Times') return bold ? fonts.TimesRomanBold : fonts.TimesRoman
  if (family === 'Courier') return bold ? fonts.CourierBold : fonts.Courier
  return bold ? fonts.HelveticaBold : fonts.Helvetica
}
