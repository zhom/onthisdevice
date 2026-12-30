/**
 * True when a part of the site's own code did not load, for example without a network before the
 * service worker has cached the page. Chrome, Firefox and Safari word it differently.
 */
export const isLoadError = (err: unknown): boolean =>
  /(?:fetch|loading) dynamically imported module|importing a module script failed/i.test(err instanceof Error ? err.message : String(err))

export const loadErrorText = (): string => 'A part of this tool did not load. Connect to the network and try again.'
