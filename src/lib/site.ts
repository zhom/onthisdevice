/** Facts about the site that more than one page states. */
export const CONTACT_EMAIL = 'contact@onthisdevice.com'
export const BLOG_URL = 'https://blog.onthisdevice.com/'
export const REPO_URL = 'https://github.com/zhom/onthisdevice'
export const OPERATOR = 'Internet Technology Services LLC'

/** An ISO date as people read it: "28 December 2026". */
export const longDate = (iso: string): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
