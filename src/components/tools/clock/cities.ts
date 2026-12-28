import { d } from '@/lib/i18n/text'

/** Cities of the world clock: name, country, IANA time zone, latitude, longitude. */
export interface City {
  id: string
  name: string
  country: string
  zone: string
  lat: number
  lon: number
}

/** Plain rows, so the names are found by the translation step. */
const ROWS: [name: string, country: string, zone: string, lat: number, lon: number][] = [
  ['Abidjan', 'Ivory Coast', 'Africa/Abidjan', 5.3, -4],
  ['Abu Dhabi', 'United Arab Emirates', 'Asia/Dubai', 24.5, 54.4],
  ['Accra', 'Ghana', 'Africa/Accra', 5.6, -0.2],
  ['Addis Ababa', 'Ethiopia', 'Africa/Addis_Ababa', 9, 38.7],
  ['Adelaide', 'Australia', 'Australia/Adelaide', -34.9, 138.6],
  ['Algiers', 'Algeria', 'Africa/Algiers', 36.8, 3.1],
  ['Almaty', 'Kazakhstan', 'Asia/Almaty', 43.2, 76.9],
  ['Amsterdam', 'Netherlands', 'Europe/Amsterdam', 52.4, 4.9],
  ['Anchorage', 'United States', 'America/Anchorage', 61.2, -149.9],
  ['Athens', 'Greece', 'Europe/Athens', 38, 23.7],
  ['Atlanta', 'United States', 'America/New_York', 33.7, -84.4],
  ['Auckland', 'New Zealand', 'Pacific/Auckland', -36.8, 174.8],
  ['Baghdad', 'Iraq', 'Asia/Baghdad', 33.3, 44.4],
  ['Baku', 'Azerbaijan', 'Asia/Baku', 40.4, 49.9],
  ['Bangalore', 'India', 'Asia/Kolkata', 13, 77.6],
  ['Bangkok', 'Thailand', 'Asia/Bangkok', 13.8, 100.5],
  ['Barcelona', 'Spain', 'Europe/Madrid', 41.4, 2.2],
  ['Beijing', 'China', 'Asia/Shanghai', 39.9, 116.4],
  ['Beirut', 'Lebanon', 'Asia/Beirut', 33.9, 35.5],
  ['Belgrade', 'Serbia', 'Europe/Belgrade', 44.8, 20.5],
  ['Berlin', 'Germany', 'Europe/Berlin', 52.5, 13.4],
  ['Bogota', 'Colombia', 'America/Bogota', 4.7, -74.1],
  ['Boston', 'United States', 'America/New_York', 42.4, -71.1],
  ['Brisbane', 'Australia', 'Australia/Brisbane', -27.5, 153],
  ['Brussels', 'Belgium', 'Europe/Brussels', 50.8, 4.4],
  ['Bucharest', 'Romania', 'Europe/Bucharest', 44.4, 26.1],
  ['Budapest', 'Hungary', 'Europe/Budapest', 47.5, 19],
  ['Buenos Aires', 'Argentina', 'America/Argentina/Buenos_Aires', -34.6, -58.4],
  ['Cairo', 'Egypt', 'Africa/Cairo', 30, 31.2],
  ['Calgary', 'Canada', 'America/Edmonton', 51, -114.1],
  ['Cape Town', 'South Africa', 'Africa/Johannesburg', -33.9, 18.4],
  ['Caracas', 'Venezuela', 'America/Caracas', 10.5, -66.9],
  ['Casablanca', 'Morocco', 'Africa/Casablanca', 33.6, -7.6],
  ['Chicago', 'United States', 'America/Chicago', 41.9, -87.6],
  ['Colombo', 'Sri Lanka', 'Asia/Colombo', 6.9, 79.9],
  ['Copenhagen', 'Denmark', 'Europe/Copenhagen', 55.7, 12.6],
  ['Dakar', 'Senegal', 'Africa/Dakar', 14.7, -17.5],
  ['Dallas', 'United States', 'America/Chicago', 32.8, -96.8],
  ['Delhi', 'India', 'Asia/Kolkata', 28.6, 77.2],
  ['Denver', 'United States', 'America/Denver', 39.7, -105],
  ['Dhaka', 'Bangladesh', 'Asia/Dhaka', 23.8, 90.4],
  ['Dubai', 'United Arab Emirates', 'Asia/Dubai', 25.2, 55.3],
  ['Dublin', 'Ireland', 'Europe/Dublin', 53.3, -6.3],
  ['Frankfurt', 'Germany', 'Europe/Berlin', 50.1, 8.7],
  ['Geneva', 'Switzerland', 'Europe/Zurich', 46.2, 6.1],
  ['Halifax', 'Canada', 'America/Halifax', 44.6, -63.6],
  ['Hanoi', 'Vietnam', 'Asia/Ho_Chi_Minh', 21, 105.8],
  ['Havana', 'Cuba', 'America/Havana', 23.1, -82.4],
  ['Helsinki', 'Finland', 'Europe/Helsinki', 60.2, 24.9],
  ['Ho Chi Minh City', 'Vietnam', 'Asia/Ho_Chi_Minh', 10.8, 106.6],
  ['Hong Kong', 'China', 'Asia/Hong_Kong', 22.3, 114.2],
  ['Honolulu', 'United States', 'Pacific/Honolulu', 21.3, -157.9],
  ['Houston', 'United States', 'America/Chicago', 29.8, -95.4],
  ['Istanbul', 'Turkey', 'Europe/Istanbul', 41, 29],
  ['Jakarta', 'Indonesia', 'Asia/Jakarta', -6.2, 106.8],
  ['Jerusalem', 'Israel', 'Asia/Jerusalem', 31.8, 35.2],
  ['Johannesburg', 'South Africa', 'Africa/Johannesburg', -26.2, 28],
  ['Kabul', 'Afghanistan', 'Asia/Kabul', 34.5, 69.2],
  ['Karachi', 'Pakistan', 'Asia/Karachi', 24.9, 67],
  ['Kathmandu', 'Nepal', 'Asia/Kathmandu', 27.7, 85.3],
  ['Kolkata', 'India', 'Asia/Kolkata', 22.6, 88.4],
  ['Kuala Lumpur', 'Malaysia', 'Asia/Kuala_Lumpur', 3.1, 101.7],
  ['Kyiv', 'Ukraine', 'Europe/Kiev', 50.5, 30.5],
  ['La Paz', 'Bolivia', 'America/La_Paz', -16.5, -68.1],
  ['Lagos', 'Nigeria', 'Africa/Lagos', 6.5, 3.4],
  ['Las Vegas', 'United States', 'America/Los_Angeles', 36.2, -115.1],
  ['Lima', 'Peru', 'America/Lima', -12, -77],
  ['Lisbon', 'Portugal', 'Europe/Lisbon', 38.7, -9.1],
  ['London', 'United Kingdom', 'Europe/London', 51.5, -0.1],
  ['Los Angeles', 'United States', 'America/Los_Angeles', 34.1, -118.2],
  ['Luxembourg', 'Luxembourg', 'Europe/Luxembourg', 49.6, 6.1],
  ['Madrid', 'Spain', 'Europe/Madrid', 40.4, -3.7],
  ['Manila', 'Philippines', 'Asia/Manila', 14.6, 121],
  ['Melbourne', 'Australia', 'Australia/Melbourne', -37.8, 145],
  ['Mexico City', 'Mexico', 'America/Mexico_City', 19.4, -99.1],
  ['Miami', 'United States', 'America/New_York', 25.8, -80.2],
  ['Milan', 'Italy', 'Europe/Rome', 45.5, 9.2],
  ['Montevideo', 'Uruguay', 'America/Montevideo', -34.9, -56.2],
  ['Montreal', 'Canada', 'America/Toronto', 45.5, -73.6],
  ['Moscow', 'Russia', 'Europe/Moscow', 55.8, 37.6],
  ['Mumbai', 'India', 'Asia/Kolkata', 19.1, 72.9],
  ['Munich', 'Germany', 'Europe/Berlin', 48.1, 11.6],
  ['Nairobi', 'Kenya', 'Africa/Nairobi', -1.3, 36.8],
  ['New York', 'United States', 'America/New_York', 40.7, -74],
  ['Osaka', 'Japan', 'Asia/Tokyo', 34.7, 135.5],
  ['Oslo', 'Norway', 'Europe/Oslo', 59.9, 10.8],
  ['Panama City', 'Panama', 'America/Panama', 9, -79.5],
  ['Paris', 'France', 'Europe/Paris', 48.9, 2.4],
  ['Perth', 'Australia', 'Australia/Perth', -32, 115.9],
  ['Philadelphia', 'United States', 'America/New_York', 40, -75.2],
  ['Phoenix', 'United States', 'America/Phoenix', 33.4, -112.1],
  ['Prague', 'Czechia', 'Europe/Prague', 50.1, 14.4],
  ['Quito', 'Ecuador', 'America/Guayaquil', -0.2, -78.5],
  ['Reykjavik', 'Iceland', 'Atlantic/Reykjavik', 64.1, -21.9],
  ['Riga', 'Latvia', 'Europe/Riga', 56.9, 24.1],
  ['Rio de Janeiro', 'Brazil', 'America/Sao_Paulo', -22.9, -43.2],
  ['Riyadh', 'Saudi Arabia', 'Asia/Riyadh', 24.7, 46.7],
  ['Rome', 'Italy', 'Europe/Rome', 41.9, 12.5],
  ['San Francisco', 'United States', 'America/Los_Angeles', 37.8, -122.4],
  ['San Jose', 'Costa Rica', 'America/Costa_Rica', 9.9, -84.1],
  ['Santiago', 'Chile', 'America/Santiago', -33.4, -70.7],
  ['Santo Domingo', 'Dominican Republic', 'America/Santo_Domingo', 18.5, -69.9],
  ['Sao Paulo', 'Brazil', 'America/Sao_Paulo', -23.6, -46.6],
  ['Seattle', 'United States', 'America/Los_Angeles', 47.6, -122.3],
  ['Seoul', 'South Korea', 'Asia/Seoul', 37.6, 127],
  ['Shanghai', 'China', 'Asia/Shanghai', 31.2, 121.5],
  ['Singapore', 'Singapore', 'Asia/Singapore', 1.3, 103.8],
  ['Sofia', 'Bulgaria', 'Europe/Sofia', 42.7, 23.3],
  ['St. John\'s', 'Canada', 'America/St_Johns', 47.6, -52.7],
  ['Stockholm', 'Sweden', 'Europe/Stockholm', 59.3, 18.1],
  ['Sydney', 'Australia', 'Australia/Sydney', -33.9, 151.2],
  ['Taipei', 'Taiwan', 'Asia/Taipei', 25, 121.6],
  ['Tallinn', 'Estonia', 'Europe/Tallinn', 59.4, 24.8],
  ['Tashkent', 'Uzbekistan', 'Asia/Tashkent', 41.3, 69.2],
  ['Tbilisi', 'Georgia', 'Asia/Tbilisi', 41.7, 44.8],
  ['Tehran', 'Iran', 'Asia/Tehran', 35.7, 51.4],
  ['Tel Aviv', 'Israel', 'Asia/Jerusalem', 32.1, 34.8],
  ['Tokyo', 'Japan', 'Asia/Tokyo', 35.7, 139.7],
  ['Toronto', 'Canada', 'America/Toronto', 43.7, -79.4],
  ['Tunis', 'Tunisia', 'Africa/Tunis', 36.8, 10.2],
  ['Ulaanbaatar', 'Mongolia', 'Asia/Ulaanbaatar', 47.9, 106.9],
  ['Vancouver', 'Canada', 'America/Vancouver', 49.3, -123.1],
  ['Vienna', 'Austria', 'Europe/Vienna', 48.2, 16.4],
  ['Vilnius', 'Lithuania', 'Europe/Vilnius', 54.7, 25.3],
  ['Warsaw', 'Poland', 'Europe/Warsaw', 52.2, 21],
  ['Washington, D.C.', 'United States', 'America/New_York', 38.9, -77],
  ['Wellington', 'New Zealand', 'Pacific/Auckland', -41.3, 174.8],
  ['Yangon', 'Myanmar', 'Asia/Yangon', 16.8, 96.2],
  ['Yerevan', 'Armenia', 'Asia/Yerevan', 40.2, 44.5],
  ['Zagreb', 'Croatia', 'Europe/Zagreb', 45.8, 16],
  ['Zurich', 'Switzerland', 'Europe/Zurich', 47.4, 8.5],
]

export const CITIES: City[] = ROWS.map(([name, country, zone, lat, lon]) => ({ id: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, country, zone, lat, lon }))

export const CITY_BY_ID = new Map(CITIES.map((c) => [c.id, c]))

/** Height of the sun over the horizon in degrees, correct to about 0.1 degree (low-precision solar formula). */
export function sunAltitude(ms: number, lat: number, lon: number): number {
  const rad = Math.PI / 180
  const days = ms / 86_400_000 + 2440587.5 - 2451545
  const g = (357.529 + 0.98560028 * days) * rad
  const q = 280.459 + 0.98564736 * days
  const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad
  const e = (23.439 - 0.00000036 * days) * rad
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l))
  const dec = Math.asin(Math.sin(e) * Math.sin(l))
  const sidereal = (18.697374558 + 24.06570982441908 * days) * 15 * rad
  const hour = sidereal + lon * rad - ra
  return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(hour)) / rad
}

const without = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Cities by name or country, names that start with the words first. */
export function findCities(query: string, limit = 8): City[] {
  const q = without(query.trim())
  if (!q) return []
  // The names as the page shows them, and in English.
  const names = (text: string) => [without(d(text)), without(text)]
  const rank = (c: City) => {
    const city = names(c.name)
    if (city.some((n) => n.startsWith(q))) return 0
    if (city.some((n) => n.includes(q))) return 1
    if (names(c.country).some((n) => n.startsWith(q))) return 2
    return c.zone.toLowerCase().replace(/_/g, ' ').includes(q) ? 3 : 9
  }
  return CITIES.map((c) => ({ c, r: rank(c) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r)
    .slice(0, limit)
    .map((x) => x.c)
}
