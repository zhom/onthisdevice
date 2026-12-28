/**
 * HTTP status code reference data for the `dev-format` batch.
 *
 * Sources are the RFCs themselves (RFC 9110 for the core semantics, plus the
 * extension RFCs named per entry) and the IANA HTTP Status Code Registry.
 * Vendor-specific codes are marked `standard: false` so the pages never imply
 * they are part of HTTP.
 */

export type StatusClass = '1xx' | '2xx' | '3xx' | '4xx' | '5xx'

export interface HttpStatus {
  code: number
  title: string
  klass: StatusClass
  /** One-sentence definition, in plain language. */
  summary: string
  /** Why a developer actually sees this one. */
  causes: string[]
  /** What to do about it. */
  fixes: string[]
  /** e.g. "RFC 9110 §15.5.5" */
  reference: string
  /** False for vendor extensions (Cloudflare, nginx, AWS). */
  standard: boolean
  /** Cacheable by default per RFC 9110 §15. */
  cacheable?: boolean
  /** Worth retrying the same request. */
  retryable?: boolean
}

export const STATUS_CLASSES: { id: StatusClass; title: string; blurb: string }[] = [
  {
    id: '1xx',
    title: '1xx Informational',
    blurb:
      'The server received the request and continues to work on it. Client libraries handle these codes, so users do not see them.',
  },
  {
    id: '2xx',
    title: '2xx Success',
    blurb:
      'The request succeeded. The codes differ in what the body contains and what the client does next.',
  },
  {
    id: '3xx',
    title: '3xx Redirection',
    blurb:
      'The client must do something more to complete the request. Check if the redirect is permanent or temporary, and if the method may change.',
  },
  {
    id: '4xx',
    title: '4xx Client Error',
    blurb:
      'The request was wrong, was not allowed, or asked for something that does not exist. The same request will normally fail again.',
  },
  {
    id: '5xx',
    title: '5xx Server Error',
    blurb:
      'The server failed. The request may be valid, so a client can wait and retry it if it is idempotent.',
  },
]

export const HTTP_STATUSES: HttpStatus[] = [
  /* ---------------------------- 1xx ---------------------------- */
  {
    code: 100,
    title: 'Continue',
    klass: '1xx',
    summary:
      'The server has received the request headers and the client should go ahead and send the body.',
    causes: [
      'The client sent `Expect: 100-continue` before uploading a large body, so it could be rejected on headers alone.',
      'curl adds this header automatically for POST bodies over 1 KB.',
    ],
    fixes: [
      'Nothing. This is a normal part of an upload.',
      'If a proxy has a problem with it, send an empty `Expect:` header. In curl: `-H "Expect:"`.',
    ],
    reference: 'RFC 9110 §15.2.1',
    standard: true,
  },
  {
    code: 101,
    title: 'Switching Protocols',
    klass: '1xx',
    summary: 'The server is switching to the protocol the client asked for in `Upgrade`.',
    causes: [
      'A WebSocket handshake succeeded. This is the response to `Upgrade: websocket`.',
      'An HTTP/1.1 to HTTP/2 upgrade over cleartext (h2c).',
    ],
    fixes: [
      'Nothing, if the WebSocket connection works.',
      'If you get 200 in place of 101, a proxy removed the `Upgrade` header. Check its configuration.',
    ],
    reference: 'RFC 9110 §15.2.2',
    standard: true,
  },
  {
    code: 102,
    title: 'Processing',
    klass: '1xx',
    summary:
      'A WebDAV interim response: the server is still working, so the client must not time out.',
    causes: ['A long-running WebDAV method such as PROPFIND or MOVE on a large collection.'],
    fixes: ['Nothing. Wait for the final status. This code is deprecated, and 103 Early Hints is used for headers sent in advance.'],
    reference: 'RFC 2518 §10.1',
    standard: true,
  },
  {
    code: 103,
    title: 'Early Hints',
    klass: '1xx',
    summary:
      'Early headers (usually `Link: rel=preload`), so the browser can load assets before the real response arrives.',
    causes: ['A server or CDN sends resource hints while the page is still being generated.'],
    fixes: [
      'Nothing. If the hints have no effect, check that the client supports them and that no proxy buffers the response.',
    ],
    reference: 'RFC 8297',
    standard: true,
  },

  /* ---------------------------- 2xx ---------------------------- */
  {
    code: 200,
    title: 'OK',
    klass: '2xx',
    summary: 'The request succeeded and the body contains the result.',
    causes: ['The normal result of GET, and of a POST or PUT that returns data.'],
    fixes: [
      'Nothing. In your own API, do not return `200 {"error": "..."}`, because clients and monitors read it as a success.',
    ],
    reference: 'RFC 9110 §15.3.1',
    standard: true,
    cacheable: true,
  },
  {
    code: 201,
    title: 'Created',
    klass: '2xx',
    summary: 'The request succeeded and created one or more new resources.',
    causes: ['A POST created a record, or a PUT went to a new URL.'],
    fixes: [
      'Include a `Location` header with the URL of the new resource.',
    ],
    reference: 'RFC 9110 §15.3.2',
    standard: true,
  },
  {
    code: 202,
    title: 'Accepted',
    klass: '2xx',
    summary: 'The request was accepted, but the work is not finished.',
    causes: ['A job was queued, such as a bulk import, a video encode or an email.'],
    fixes: [
      'Return a status URL that the client can poll.',
    ],
    reference: 'RFC 9110 §15.3.3',
    standard: true,
  },
  {
    code: 203,
    title: 'Non-Authoritative Information',
    klass: '2xx',
    summary:
      'The request succeeded, but a proxy changed the response of the origin.',
    causes: ['A proxy that compresses images, strips comments or rewrites HTML.'],
    fixes: [
      'To get the original bytes, send `Cache-Control: no-transform`.',
    ],
    reference: 'RFC 9110 §15.3.4',
    standard: true,
    cacheable: true,
  },
  {
    code: 204,
    title: 'No Content',
    klass: '2xx',
    summary: 'The request succeeded, and there is no body.',
    causes: ['A successful DELETE, a PUT that returns nothing, or a form saved with JavaScript.'],
    fixes: [
      'Do not send a body with a 204, because HTTP/1.1 clients misread it.',
      'If your `fetch` code fails when it parses JSON, check for `response.status === 204` before `.json()`.',
    ],
    reference: 'RFC 9110 §15.3.5',
    standard: true,
    cacheable: true,
  },
  {
    code: 205,
    title: 'Reset Content',
    klass: '2xx',
    summary: 'The request succeeded, and the client should reset the view, for example clear the form.',
    causes: ['A form for entering many records.'],
    fixes: ['Rare in modern apps. A 204 and a reset in the client are more common.'],
    reference: 'RFC 9110 §15.3.6',
    standard: true,
  },
  {
    code: 206,
    title: 'Partial Content',
    klass: '2xx',
    summary: 'The server returns only the byte range that the client asked for.',
    causes: [
      'Seeking in a video.',
      'Resuming a download.',
      'A client sent a `Range` header.',
    ],
    fixes: [
      'Include `Content-Range`. For a single range, `Content-Length` is the size of the part.',
      'If seeking does not work in a `<video>` element, the server probably ignores `Range` and returns 200 with the whole file.',
    ],
    reference: 'RFC 9110 §15.3.7',
    standard: true,
    cacheable: true,
  },
  {
    code: 207,
    title: 'Multi-Status',
    klass: '2xx',
    summary: 'A WebDAV response whose XML body carries a separate status for each sub-request.',
    causes: ['A PROPFIND or batch operation on several resources.'],
    fixes: [
      'Read the body. Single entries can still be 403 or 424.',
    ],
    reference: 'RFC 4918 §11.1',
    standard: true,
  },
  {
    code: 208,
    title: 'Already Reported',
    klass: '2xx',
    summary:
      'In a WebDAV 207 body, marks a resource whose members were already listed.',
    causes: ['A recursive PROPFIND on a collection that appears in more than one binding.'],
    fixes: ['Nothing. The code prevents sending the same subtree twice.'],
    reference: 'RFC 5842 §7.1',
    standard: true,
  },
  {
    code: 226,
    title: 'IM Used',
    klass: '2xx',
    summary:
      'The server applied an instance manipulation, such as a delta encoding.',
    causes: ['Delta encoding with `A-IM: feed`, used by a few RSS caches.'],
    fixes: ['Nothing. This code is very rare.'],
    reference: 'RFC 3229 §10.4.1',
    standard: true,
  },

  /* ---------------------------- 3xx ---------------------------- */
  {
    code: 300,
    title: 'Multiple Choices',
    klass: '3xx',
    summary: 'The request has more than one possible response, and the client must choose.',
    causes: ['Agent-driven content negotiation, almost never used on the web.'],
    fixes: ['Use server-driven negotiation with `Vary` and one 200.'],
    reference: 'RFC 9110 §15.4.1',
    standard: true,
    cacheable: true,
  },
  {
    code: 301,
    title: 'Moved Permanently',
    klass: '3xx',
    summary: 'The resource has a new permanent URL, given in `Location`.',
    causes: [
      'A site moved to HTTPS, to a new domain, or from /old-page to /new-page.',
      'A rule that adds or removes a trailing slash or www.',
    ],
    fixes: [
      'Browsers cache a 301 for a long time, so visitors can still be redirected after you fix a mistake. Test with 302 first.',
      'For SEO, a 301 passes ranking signals. A 302 does not do so reliably.',
      'Old clients can turn a POST into a GET on a 301. Use 308 to keep the method.',
    ],
    reference: 'RFC 9110 §15.4.2',
    standard: true,
    cacheable: true,
  },
  {
    code: 302,
    title: 'Found',
    klass: '3xx',
    summary: 'The resource is temporarily at a different URL. Keep using the original URL.',
    causes: [
      'A redirect back to the requested page after a login.',
      'Most web frameworks send 302 for `redirect()`.',
    ],
    fixes: [
      'Many clients change a POST to a GET on a 302. Use 303 if you want that, and 307 if you do not.',
    ],
    reference: 'RFC 9110 §15.4.3',
    standard: true,
  },
  {
    code: 303,
    title: 'See Other',
    klass: '3xx',
    summary: 'The result of the request is at another URL, which the client should fetch with GET.',
    causes: ['The POST/Redirect/GET pattern, so that a browser refresh does not send a form twice.'],
    fixes: [
      'Use this code to show a result page after a form is submitted.',
    ],
    reference: 'RFC 9110 §15.4.4',
    standard: true,
  },
  {
    code: 304,
    title: 'Not Modified',
    klass: '3xx',
    summary:
      'The copy in the client cache is still correct, so no body is sent.',
    causes: [
      'The client sent `If-None-Match` with an ETag that still matches.',
      'The client sent `If-Modified-Since` and the resource has not changed.',
    ],
    fixes: [
      'Do not send a body with a 304. Repeat the headers that a 200 would have, such as `ETag` and `Cache-Control`.',
      'If clients show old content, your ETag probably does not change with the content. Use a hash of the body.',
    ],
    reference: 'RFC 9110 §15.4.5',
    standard: true,
  },
  {
    code: 305,
    title: 'Use Proxy',
    klass: '3xx',
    summary: 'Deprecated. The resource must be requested through the proxy in `Location`.',
    causes: ['Almost never seen. It was deprecated for security reasons.'],
    fixes: ['Do not use it. Browsers ignore it.'],
    reference: 'RFC 9110 §15.4.6',
    standard: true,
  },
  {
    code: 307,
    title: 'Temporary Redirect',
    klass: '3xx',
    summary:
      'Like 302, but the client must keep the method and the body.',
    causes: [
      'An API sends a POST to another host.',
      'A browser upgrades HTTP to HTTPS because of HSTS.',
    ],
    fixes: [
      'Use it for redirects of requests that are not GET.',
    ],
    reference: 'RFC 9110 §15.4.8',
    standard: true,
  },
  {
    code: 308,
    title: 'Permanent Redirect',
    klass: '3xx',
    summary: 'Like 301, but the client must keep the method and the body.',
    causes: ['An API endpoint that moved permanently and receives POSTs.'],
    fixes: [
      'Browsers cache it for a long time, like a 301. Check the destination before you deploy.',
    ],
    reference: 'RFC 9110 §15.4.9',
    standard: true,
    cacheable: true,
  },

  /* ---------------------------- 4xx ---------------------------- */
  {
    code: 400,
    title: 'Bad Request',
    klass: '4xx',
    summary: 'The server cannot process the request because it is malformed.',
    causes: [
      'Invalid JSON in the body, such as a trailing comma or a truncated payload.',
      'A header that is too large or contains an illegal character.',
      'An invalid percent-encoding in the query string, such as a bare `%`.',
      'A missing required parameter, if the API uses 400 for that.',
    ],
    fixes: [
      'Log the raw body on the server and validate it.',
      'If the request works with curl but not in a browser, compare the headers. Look for an extra cookie or a very large `Authorization` header.',
      'nginx returns 400 for request headers that are too large, before your application sees them. Raise `large_client_header_buffers`.',
    ],
    reference: 'RFC 9110 §15.5.1',
    standard: true,
  },
  {
    code: 401,
    title: 'Unauthorized',
    klass: '4xx',
    summary:
      'The request has no valid credentials, so the client is not signed in.',
    causes: [
      'No `Authorization` header, or an expired token.',
      'A token signed with the wrong key, or for the wrong audience.',
      'Wrong user name or password in basic authentication.',
    ],
    fixes: [
      'In your API, send a `WWW-Authenticate` header with every 401, as the specification requires.',
      'Refresh the token and retry once.',
      'For a user who is signed in but not allowed, use 403.',
    ],
    reference: 'RFC 9110 §15.5.2',
    standard: true,
  },
  {
    code: 402,
    title: 'Payment Required',
    klass: '4xx',
    summary: 'Reserved for future use. Some services use it for a payment or quota limit.',
    causes: ['A subscription expired, or the credit is used up.'],
    fixes: [
      'Read the response body and the documentation of the service, because this code has no standard meaning.',
    ],
    reference: 'RFC 9110 §15.5.3',
    standard: true,
  },
  {
    code: 403,
    title: 'Forbidden',
    klass: '4xx',
    summary:
      'The server understood the request and refuses it. Signing in again does not help.',
    causes: [
      'The user is signed in but does not have the permission or role.',
      'The web server cannot read a static file because of its permissions.',
      'The folder has no index file, and directory listing is off.',
      'A firewall, bot rule or IP allowlist blocked the request.',
      'S3: the bucket policy denies access, or the object does not exist and the bucket reports 403.',
    ],
    fixes: [
      'Use 401 when the client is not signed in, and 403 when it is signed in but not allowed.',
      'For static files, check the owner, the mode (`chmod 644` for files, `755` for directories) and the SELinux context.',
      'For a CDN or firewall, find the request ID from the response headers in its logs.',
    ],
    reference: 'RFC 9110 §15.5.4',
    standard: true,
  },
  {
    code: 404,
    title: 'Not Found',
    klass: '4xx',
    summary: 'The server has nothing at this URL.',
    causes: [
      'The URL has a typo, is old, or has the wrong upper or lower case on a Linux server.',
      'The route is in your code but not in the deployed build.',
      'A single-page app has no rewrite rule for its routes.',
      'The resource was deleted.',
    ],
    fixes: [
      'Look for the requested path in the server log to see if the request reached your application.',
      'For a single-page app, add a rewrite of all paths to `index.html`.',
      'Show a 404 page with a search field and links.',
      'Do not send the 404 page with status 200. Search engines treat that as a "soft 404".',
    ],
    reference: 'RFC 9110 §15.5.5',
    standard: true,
    cacheable: true,
  },
  {
    code: 405,
    title: 'Method Not Allowed',
    klass: '4xx',
    summary: 'The URL exists, but not for this HTTP method.',
    causes: [
      'A POST to a route that has only GET.',
      'A redirect for a trailing slash that turns a POST into a GET.',
      'A POST to a static host that has only GET and HEAD.',
    ],
    fixes: [
      'Read the `Allow` header in the response, which lists the supported methods. A 405 must include it.',
      'If the same call works in Postman, look for a redirect before the failing request.',
    ],
    reference: 'RFC 9110 §15.5.6',
    standard: true,
  },
  {
    code: 406,
    title: 'Not Acceptable',
    klass: '4xx',
    summary:
      'The server cannot give a response that matches the `Accept` headers of the client.',
    causes: [
      'A client asks for `Accept: application/xml` from an API that has only JSON.',
      '`Accept-Language` or `Accept-Encoding` is too strict.',
      'On shared hosting, mod_security rules often return 406 for requests they block.',
    ],
    fixes: [
      'Send `Accept: */*` to see if the header is the cause.',
      'If your API has one format, ignore `Accept` and return it with a 200.',
    ],
    reference: 'RFC 9110 §15.5.7',
    standard: true,
  },
  {
    code: 407,
    title: 'Proxy Authentication Required',
    klass: '4xx',
    summary: 'Like 401, but a proxy needs the credentials.',
    causes: ['A corporate HTTP proxy that needs a login.'],
    fixes: [
      'Set the proxy credentials in the client (`https_proxy=http://user:pass@host:port`). The `Proxy-Authenticate` header names the scheme.',
    ],
    reference: 'RFC 9110 §15.5.8',
    standard: true,
  },
  {
    code: 408,
    title: 'Request Timeout',
    klass: '4xx',
    summary: 'The client took too long to send the complete request.',
    causes: [
      'A slow upload on a poor connection.',
      'The server closed an idle keep-alive connection.',
      'A client opened a connection and sent nothing.',
    ],
    fixes: [
      'Raise the read timeout of the server for endpoints with large uploads.',
      'You can retry idempotent requests.',
    ],
    reference: 'RFC 9110 §15.5.9',
    standard: true,
    retryable: true,
  },
  {
    code: 409,
    title: 'Conflict',
    klass: '4xx',
    summary: 'The request conflicts with the current state of the resource.',
    causes: [
      'The unique key already exists.',
      'The record changed after you read it.',
      'A push was rejected because the branch moved.',
    ],
    fixes: [
      'In the body, say which field conflicts and its current value.',
      'For concurrent edits, use ETags and `If-Match`, so the client can read the record again and retry.',
    ],
    reference: 'RFC 9110 §15.5.10',
    standard: true,
  },
  {
    code: 410,
    title: 'Gone',
    klass: '4xx',
    summary: 'The resource was here and was removed permanently.',
    causes: ['An endpoint that was retired, or a deleted account page.'],
    fixes: [
      'Use 410 when you know that the resource will not come back. Search engines drop it faster than a 404.',
    ],
    reference: 'RFC 9110 §15.5.11',
    standard: true,
    cacheable: true,
  },
  {
    code: 411,
    title: 'Length Required',
    klass: '4xx',
    summary: 'The server refuses the request without a `Content-Length` header.',
    causes: ['A chunked or streaming request to a server that does not accept one.'],
    fixes: ['Send the whole body with a `Content-Length`.'],
    reference: 'RFC 9110 §15.5.12',
    standard: true,
  },
  {
    code: 412,
    title: 'Precondition Failed',
    klass: '4xx',
    summary: 'A condition such as `If-Match` or `If-Unmodified-Since` was not met.',
    causes: ['The ETag you sent is not the current one, because the resource changed.'],
    fixes: ['Get the resource again, apply your change to the new version and retry.'],
    reference: 'RFC 9110 §15.5.13',
    standard: true,
  },
  {
    code: 413,
    title: 'Content Too Large',
    klass: '4xx',
    summary: 'The request body is larger than the server accepts.',
    causes: [
      'A file upload over the server limit.',
      'nginx `client_max_body_size` (default 1 MB).',
      'Apache `LimitRequestBody`; PHP `upload_max_filesize` / `post_max_size`.',
      'The payload limit of an API gateway (AWS API Gateway: 10 MB).',
    ],
    fixes: [
      'Raise the limit in each place: the proxy, the app server and the language runtime.',
      'For large files, use chunked uploads or a presigned URL that goes directly to the storage.',
      'Older names are "Payload Too Large" and "Request Entity Too Large".',
    ],
    reference: 'RFC 9110 §15.5.14',
    standard: true,
  },
  {
    code: 414,
    title: 'URI Too Long',
    klass: '4xx',
    summary: 'The URL is longer than the server accepts.',
    causes: [
      'A GET with a very long query string, such as a large search form.',
      'nginx `large_client_header_buffers`, Apache `LimitRequestLine` (default 8190 bytes).',
    ],
    fixes: ['Send the data in a POST body, or shorten the parameters.'],
    reference: 'RFC 9110 §15.5.15',
    standard: true,
  },
  {
    code: 415,
    title: 'Unsupported Media Type',
    klass: '4xx',
    summary: 'The endpoint does not accept the format in `Content-Type`.',
    causes: [
      'Sending JSON without `Content-Type: application/json`.',
      'A form body (`application/x-www-form-urlencoded`) for an API that has only JSON, or the reverse.',
      'A missing `charset`, if the server needs one.',
    ],
    fixes: [
      'Set `Content-Type` yourself. `fetch()` sends `text/plain` for a string body, a common cause of this error.',
    ],
    reference: 'RFC 9110 §15.5.16',
    standard: true,
  },
  {
    code: 416,
    title: 'Range Not Satisfiable',
    klass: '4xx',
    summary: 'The requested byte range is outside the resource.',
    causes: ['A resumed download whose local file is larger than the remote one.'],
    fixes: [
      'Delete the partial file and start again, or send a HEAD first to read `Content-Length`.',
    ],
    reference: 'RFC 9110 §15.5.17',
    standard: true,
  },
  {
    code: 417,
    title: 'Expectation Failed',
    klass: '4xx',
    summary: 'The server cannot do what the `Expect` header asks.',
    causes: ['A proxy that does not support `Expect: 100-continue`.'],
    fixes: ['Send an empty header. In curl: `-H "Expect:"`.'],
    reference: 'RFC 9110 §15.5.18',
    standard: true,
  },
  {
    code: 418,
    title: "I'm a teapot",
    klass: '4xx',
    summary:
      "An April Fools' joke from 1998: a teapot refuses to brew coffee.",
    causes: ['Someone added it for fun, or an API sends it to bots.'],
    fixes: [
      'Do not use it for a real error. IANA reserves the number so that nobody gives it another meaning.',
    ],
    reference: 'RFC 2324 §2.3.2',
    standard: true,
  },
  {
    code: 421,
    title: 'Misdirected Request',
    klass: '4xx',
    summary:
      'The request went to a server that cannot answer for this host name.',
    causes: [
      'In HTTP/2, the client reused a connection for a second host name with the same IP and certificate.',
      'A TLS certificate has several domains, but the server is not configured for all of them.',
    ],
    fixes: [
      'Clients should retry on a new connection. On the server, configure every host name of a shared certificate.',
    ],
    reference: 'RFC 9110 §15.5.20',
    standard: true,
    retryable: true,
  },
  {
    code: 422,
    title: 'Unprocessable Content',
    klass: '4xx',
    summary:
      'The syntax is correct, but the data does not pass validation.',
    causes: [
      'Valid JSON with a wrong value, such as an email without an @ or an end date before the start date.',
      'Rails, Laravel and FastAPI use 422 for validation errors.',
    ],
    fixes: [
      'In your API, return the error of each field in the body.',
      'If the body cannot be parsed, use 400.',
    ],
    reference: 'RFC 9110 §15.5.21',
    standard: true,
  },
  {
    code: 423,
    title: 'Locked',
    klass: '4xx',
    summary: 'The WebDAV resource is locked.',
    causes: ['Another client holds a WebDAV write lock.'],
    fixes: ['Wait for the lock to end, or send the correct lock token in `If`.'],
    reference: 'RFC 4918 §11.3',
    standard: true,
  },
  {
    code: 424,
    title: 'Failed Dependency',
    klass: '4xx',
    summary: 'The request failed because an earlier request that it needs failed.',
    causes: ['An earlier operation in the same WebDAV batch failed.'],
    fixes: ['Fix the first failed request.'],
    reference: 'RFC 4918 §11.4',
    standard: true,
  },
  {
    code: 425,
    title: 'Too Early',
    klass: '4xx',
    summary:
      'The server does not process a request in TLS early data, because an attacker could replay it.',
    causes: ['A request that is not idempotent was sent in a TLS 1.3 0-RTT handshake.'],
    fixes: ['Retry after the handshake. Do not send POSTs in early data.'],
    reference: 'RFC 8470 §5.2',
    standard: true,
    retryable: true,
  },
  {
    code: 426,
    title: 'Upgrade Required',
    klass: '4xx',
    summary: 'The server refuses this protocol version and names another in `Upgrade`.',
    causes: ['The server needs TLS or HTTP/2.'],
    fixes: ['Follow the `Upgrade` header. Some APIs also use this code to require a newer client version.'],
    reference: 'RFC 9110 §15.5.22',
    standard: true,
  },
  {
    code: 428,
    title: 'Precondition Required',
    klass: '4xx',
    summary:
      'The server needs a conditional request, so that clients do not overwrite each other’s changes.',
    causes: ['An API that needs `If-Match` for every update.'],
    fixes: ['Get the resource and send its ETag in `If-Match: "<etag>"`.'],
    reference: 'RFC 6585 §3',
    standard: true,
  },
  {
    code: 429,
    title: 'Too Many Requests',
    klass: '4xx',
    summary: 'The client sent too many requests in a period (rate limit).',
    causes: [
      'A polling loop or a batch job without a limit.',
      'Many users behind one IP address, such as an office or a CI runner.',
      'After a failure, all clients retry at the same time.',
    ],
    fixes: [
      'Wait for the time in `Retry-After`. If it is missing, use exponential backoff with jitter.',
      'Cache responses and combine requests.',
      'On the server, send `RateLimit-Limit`, `RateLimit-Remaining` and `RateLimit-Reset`, so clients can slow down.',
    ],
    reference: 'RFC 6585 §4',
    standard: true,
    retryable: true,
  },
  {
    code: 431,
    title: 'Request Header Fields Too Large',
    klass: '4xx',
    summary: 'One header, or all headers together, are too large.',
    causes: [
      'The cookies of a domain have grown too large.',
      'A very long `Referer` or a huge JWT in `Authorization`.',
    ],
    fixes: [
      'Clear the cookies of the domain to check the cause, then set fewer or smaller ones.',
      'Keep JWTs small, or put only a session ID in the cookie.',
    ],
    reference: 'RFC 6585 §5',
    standard: true,
  },
  {
    code: 451,
    title: 'Unavailable For Legal Reasons',
    klass: '4xx',
    summary: 'Access is denied because of a legal demand.',
    causes: ['A copyright takedown, a blocking order or a geographic restriction.'],
    fixes: [
      'The response should name who demanded the block in a `Link` header with `rel="blocked-by"`.',
      "The number refers to Ray Bradbury's Fahrenheit 451.",
    ],
    reference: 'RFC 7725',
    standard: true,
  },
  {
    code: 499,
    title: 'Client Closed Request',
    klass: '4xx',
    summary: 'A code of nginx: the client disconnected before the server replied.',
    causes: [
      'A user left the page or pressed stop during a slow request.',
      'The timeout of a load balancer or client is shorter than the response time of the server.',
      'A mobile client lost its connection.',
    ],
    fixes: [
      'Single cases are harmless. If there are many, compare `upstream_response_time` with the client timeout.',
    ],
    reference: 'nginx (non-standard)',
    standard: false,
  },

  /* ---------------------------- 5xx ---------------------------- */
  {
    code: 500,
    title: 'Internal Server Error',
    klass: '5xx',
    summary: 'The server had an error that it did not handle.',
    causes: [
      'An unhandled exception in application code.',
      'A failed database connection, or a missing environment variable in the deployed build.',
      'A syntax error in the server configuration, or a wrong `.htaccess` directive.',
      'File permissions that stop a script from running.',
    ],
    fixes: [
      'Read the server error log. For nginx it is usually `/var/log/nginx/error.log`. On a hosting platform, use its log stream.',
      'Repeat the request in a test environment with stack traces on.',
      'In your responses, send a request ID and not a stack trace.',
    ],
    reference: 'RFC 9110 §15.6.1',
    standard: true,
    retryable: true,
  },
  {
    code: 501,
    title: 'Not Implemented',
    klass: '5xx',
    summary: 'The server does not support what the request needs.',
    causes: ['An unknown HTTP method, such as PATCH on an old server, or a route that is not implemented yet.'],
    fixes: [
      'Use another method. With 501 the whole server lacks it, and with 405 only this URL.',
    ],
    reference: 'RFC 9110 §15.6.2',
    standard: true,
    cacheable: true,
  },
  {
    code: 502,
    title: 'Bad Gateway',
    klass: '5xx',
    summary:
      'A proxy got an invalid response, or none, from the server behind it.',
    causes: [
      'The application crashed or does not listen on the expected port or socket.',
      'The application sent a malformed response or closed the connection early.',
      'During a deploy, the old process stopped before the new one was ready.',
      'All targets of the load balancer fail their health check.',
    ],
    fixes: [
      'Check that the application runs and listens on the address the proxy uses (`ss -ltnp`).',
      'Read the error log of the proxy. nginx logs the address and the reason.',
      'When you deploy, stop the old process only after the new one is healthy.',
    ],
    reference: 'RFC 9110 §15.6.3',
    standard: true,
    retryable: true,
  },
  {
    code: 503,
    title: 'Service Unavailable',
    klass: '5xx',
    summary: 'The server cannot handle the request now, because it is overloaded or in maintenance.',
    causes: [
      'Planned maintenance.',
      'All workers or connections are in use.',
      'Autoscaling is slower than a rise in traffic.',
      'A database, cache or other dependency cannot be reached.',
    ],
    fixes: [
      'On your server, send a `Retry-After` header.',
      'Check for slow queries that hold connections before you add capacity.',
      'For planned maintenance, return 503 and not 500, so that search engines keep the page.',
    ],
    reference: 'RFC 9110 §15.6.4',
    standard: true,
    retryable: true,
  },
  {
    code: 504,
    title: 'Gateway Timeout',
    klass: '5xx',
    summary: 'A proxy did not get a response from the server behind it in time.',
    causes: [
      'A query or an external API call takes longer than the proxy timeout.',
      'nginx `proxy_read_timeout` (default 60 s); AWS ALB idle timeout (default 60 s); Cloudflare (100 s).',
      'A deadlock or an endless loop in the application.',
    ],
    fixes: [
      'Find the slow operation first. A higher timeout only hides it.',
      'For long jobs, return 202 with a URL for the status.',
      'The shortest timeout on the way applies, so set all of them.',
    ],
    reference: 'RFC 9110 §15.6.5',
    standard: true,
    retryable: true,
  },
  {
    code: 505,
    title: 'HTTP Version Not Supported',
    klass: '5xx',
    summary: 'The server does not support the HTTP version of the request.',
    causes: ['A very old client, or a malformed request line.'],
    fixes: ['Check the request for damage. A real version problem is rare.'],
    reference: 'RFC 9110 §15.6.6',
    standard: true,
  },
  {
    code: 506,
    title: 'Variant Also Negotiates',
    klass: '5xx',
    summary: 'A content-negotiation error: the chosen variant negotiates again.',
    causes: ['Transparent content negotiation in a loop.'],
    fixes: ['Fix the negotiation configuration of the server.'],
    reference: 'RFC 2295 §8.1',
    standard: true,
  },
  {
    code: 507,
    title: 'Insufficient Storage',
    klass: '5xx',
    summary: 'The server has no space to store what the request needs.',
    causes: ['A WebDAV quota is used up, or the disk is full.'],
    fixes: ['Free space or raise the quota. Also check the inodes (`df -i`).'],
    reference: 'RFC 4918 §11.5',
    standard: true,
  },
  {
    code: 508,
    title: 'Loop Detected',
    klass: '5xx',
    summary: 'The server found an endless loop while it processed the request.',
    causes: ['A WebDAV collection that contains itself.'],
    fixes: ['Remove the binding that makes the loop.'],
    reference: 'RFC 5842 §7.2',
    standard: true,
  },
  {
    code: 510,
    title: 'Not Extended',
    klass: '5xx',
    summary: 'The request needs an extension that it does not have.',
    causes: ['An HTTP extension framework that almost nothing uses.'],
    fixes: ['This code is obsolete, so check the server configuration.'],
    reference: 'RFC 2774 §7',
    standard: true,
  },
  {
    code: 511,
    title: 'Network Authentication Required',
    klass: '5xx',
    summary: 'The client must sign in to the network first, as on public Wi-Fi.',
    causes: ['Hotel, airport or café Wi-Fi that needs a sign-in.'],
    fixes: [
      'Open any plain HTTP page to see the sign-in page.',
    ],
    reference: 'RFC 6585 §6',
    standard: true,
  },
  {
    code: 520,
    title: 'Web Server Returned an Unknown Error',
    klass: '5xx',
    summary: 'Cloudflare: the origin server sent a response that Cloudflare could not read.',
    causes: [
      'The origin sent an empty response or too many headers.',
      'The origin crashed or reset the TCP connection.',
    ],
    fixes: [
      'Send a request directly to the IP address of the origin, with a `Host` header, to see its response.',
      'Look for a crash in the origin logs at the same time.',
    ],
    reference: 'Cloudflare (non-standard)',
    standard: false,
  },
  {
    code: 521,
    title: 'Web Server Is Down',
    klass: '5xx',
    summary: 'Cloudflare: the origin server refused the connection.',
    causes: [
      'The web server process does not run.',
      'A firewall blocks the IP ranges of Cloudflare.',
    ],
    fixes: [
      'Check that the origin listens, then allow the Cloudflare IP ranges in the firewall.',
    ],
    reference: 'Cloudflare (non-standard)',
    standard: false,
  },
  {
    code: 522,
    title: 'Connection Timed Out',
    klass: '5xx',
    summary: 'Cloudflare: no TCP connection to the origin server was made in time.',
    causes: ['Packet loss, an overloaded origin, or a firewall that drops packets.'],
    fixes: ['Check the load of the origin and its firewall rules.'],
    reference: 'Cloudflare (non-standard)',
    standard: false,
  },
  {
    code: 523,
    title: 'Origin Is Unreachable',
    klass: '5xx',
    summary: 'Cloudflare: there is no route to the origin server.',
    causes: ['A DNS record with a wrong or old IP address.'],
    fixes: ['Check the A or AAAA record and that the IP address can be reached.'],
    reference: 'Cloudflare (non-standard)',
    standard: false,
  },
  {
    code: 524,
    title: 'A Timeout Occurred',
    klass: '5xx',
    summary:
      'Cloudflare: the origin server accepted the connection but did not respond within 100 seconds.',
    causes: ['A long request, such as a report, an export or a large upload.'],
    fixes: [
      'Move the work to a background job, or use a subdomain that does not go through the proxy.',
    ],
    reference: 'Cloudflare (non-standard)',
    standard: false,
  },
  {
    code: 525,
    title: 'SSL Handshake Failed',
    klass: '5xx',
    summary: 'Cloudflare: the TLS handshake with the origin server failed.',
    causes: [
      'The origin has no valid certificate, and the SSL mode is Full (strict).',
      'No common cipher or TLS version.',
    ],
    fixes: ['Install a valid certificate on the origin, or choose an SSL mode that the origin supports.'],
    reference: 'Cloudflare (non-standard)',
    standard: false,
  },
  {
    code: 526,
    title: 'Invalid SSL Certificate',
    klass: '5xx',
    summary:
      'Cloudflare: the certificate of the origin server is not valid for Full (strict) mode.',
    causes: ['The certificate is self-signed, expired or for another host name.'],
    fixes: ['Install a certificate from a trusted CA or a Cloudflare Origin CA certificate.'],
    reference: 'Cloudflare (non-standard)',
    standard: false,
  },
]

export const STATUS_BY_CODE: Map<number, HttpStatus> = new Map(
  HTTP_STATUSES.map((status) => [status.code, status]),
)

export function statusClassOf(code: number): StatusClass {
  if (code < 200) return '1xx'
  if (code < 300) return '2xx'
  if (code < 400) return '3xx'
  if (code < 500) return '4xx'
  return '5xx'
}
