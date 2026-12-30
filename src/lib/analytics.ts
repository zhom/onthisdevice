/**
 * Counts page views with Micaforge, without cookies. The count goes to this site
 * (src/worker/visits.ts), so the Content-Security-Policy still names no other host.
 *
 * Tools keep inputs in the address (?value=, #target=) and put file names and results in links.
 * So the count has the path only, and clicks on links and downloads are never read.
 * A copy of the site on another host counts nothing.
 */
import { init } from '@micaforge/sdk'

const MICAFORGE_SITE_ID = 61

const optedOut = 'globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true

if (location.hostname === 'onthisdevice.com' && !optedOut) {
  init({
    site: MICAFORGE_SITE_ID,
    stripQuery: true,
    spa: false,
    outbound: false,
    downloads: false,
    vitals: false,
    respectDnt: true,
  })
}
