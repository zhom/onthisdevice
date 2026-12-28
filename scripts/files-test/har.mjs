import { MARK, RULES, parseHar, sanitizeHar } from '../../src/lib/files/har/sanitize.ts'

const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.c2lnbmF0dXJl'
const sample = () => ({
  log: {
    version: '1.2',
    creator: { name: 'WebInspector', version: '537.36' },
    pages: [{ id: 'page_1', title: 'https://app.example.com/?token=PAGESECRET&tab=2' }],
    entries: [
      {
        serverIPAddress: '93.184.216.34',
        _initiator: { type: 'script', url: 'https://app.example.com/a.js?key=INITSECRET' },
        request: {
          method: 'POST',
          url: 'https://user:URLPASS@api.example.com/v1/login?page=3&access_token=QUERYSECRET&empty=',
          headers: [
            { name: 'Authorization', value: 'Bearer HEADERSECRET1234' },
            { name: 'cookie', value: 'sid=COOKIESECRET' },
            { name: 'X-CSRF-Token', value: 'CSRFSECRET' },
            { name: 'Accept', value: '*/*' },
            { name: 'Referer', value: 'https://app.example.com/?code=REFSECRET&q=shoes' },
            { name: 'X-Forwarded-For', value: '10.1.2.3' },
          ],
          cookies: [{ name: 'sid', value: 'COOKIESECRET', path: '/' }],
          queryString: [{ name: 'page', value: '3' }, { name: 'access_token', value: 'QUERYSECRET' }],
          postData: { mimeType: 'application/json; charset=utf-8', text: '{"password":"BODYSECRET"}', params: [{ name: 'password', value: 'BODYSECRET' }] },
        },
        response: {
          status: 200,
          headers: [{ name: 'Set-Cookie', value: 'sid=NEWSECRET; HttpOnly' }, { name: 'X-Note', value: `for ada@example.com ${jwt}` }],
          cookies: [{ name: 'sid', value: 'NEWSECRET' }],
          redirectURL: '/next?state=STATESECRET',
          content: { size: 20, mimeType: 'application/json', text: 'eyJBTlNXRVJTRUNSRVQifQ==', encoding: 'base64' },
        },
        _webSocketMessages: [{ type: 'send', data: 'WSSECRET' }, { type: 'receive', data: 'WSANSWER' }],
      },
    ],
  },
})
const all = new Set(RULES.map((r) => r.id))

export async function run(t) {
  let r = sanitizeHar(sample(), all)
  const text = JSON.stringify(r.har)
  for (const secret of ['PAGESECRET', 'INITSECRET', 'URLPASS', 'QUERYSECRET', 'HEADERSECRET', 'COOKIESECRET', 'CSRFSECRET', 'REFSECRET', 'BODYSECRET', 'NEWSECRET', 'STATESECRET', 'ada@example.com', jwt, 'WSSECRET', 'WSANSWER', 'eyJBTlNXRVJTRUNSRVQ', '93.184.216.34', '10.1.2.3']) t.check(`${secret} is gone`, !text.includes(secret))
  const entry = r.har.log.entries[0]
  t.eq('address keeps its other parts', entry.request.url, `https://${MARK}@api.example.com/v1/login?page=3&access_token=${MARK}&empty=`)
  t.eq('normal parameter stays', entry.request.queryString[0], { name: 'page', value: '3' })
  t.eq('normal header stays', entry.request.headers[3], { name: 'Accept', value: '*/*' })
  t.eq('referer keeps the search', entry.request.headers[4].value, `https://app.example.com/?code=${MARK}&q=shoes`)
  t.eq('cookie name stays', entry.request.cookies[0], { name: 'sid', value: MARK, path: '/' })
  t.eq('content keeps size and type', entry.response.content, { size: 20, mimeType: 'application/json', text: MARK })
  t.eq('status stays', entry.response.status, 200)
  t.eq('facts', [r.requests, r.hosts], [1, ['api.example.com']])
  const got = (rule, name) => r.removals.find((x) => x.rule === rule && x.name === name)?.count
  t.eq('list of removals', [got('auth', 'Authorization'), got('auth', 'X-CSRF-Token'), got('query', 'access_token'), got('request-body', 'application/json'), got('response-body', 'application/json'), got('tokens', 'Email address'), got('tokens', 'JWT'), got('ip', 'Server address')], [1, 1, 1, 1, 1, 1, 1, 1])
  t.eq('hosts of a removal', r.removals[0].hosts, ['api.example.com'])

  r = sanitizeHar(sample(), new Set())
  t.eq('no rules change nothing', JSON.stringify(r.har), JSON.stringify(sample()))
  r = sanitizeHar(sample(), new Set(['cookies']))
  t.check('one rule only', JSON.stringify(r.har).includes('HEADERSECRET') && !JSON.stringify(r.har).includes('COOKIESECRET'))
  r = sanitizeHar(sample(), new Set(), ['shoes'])
  t.check('own words', !JSON.stringify(r.har).includes('shoes') && r.removals[0].name === 'Your own words')
  await t.fails('not json', () => parseHar('{'), /not valid JSON/)
  await t.fails('other json', () => parseHar('{"a":1}'), /not a HAR/)
}
