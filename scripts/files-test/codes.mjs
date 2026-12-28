import { readContent } from '../../src/lib/files/codes/content.ts'

const field = (c, id) => c.fields.find((f) => f.id === id)?.value

export function run(t) {
  let c = readContent('https://example.com/a?b=1', 'QRCode')
  t.eq('url kind', c.kind, 'url')
  t.eq('url href', c.action.href, 'https://example.com/a?b=1')
  t.eq('url no warnings', c.warnings.length, 0)
  t.eq('www gets https', readContent('www.example.com/x', 'QRCode').action.href, 'https://www.example.com/x')
  t.check('http warning', readContent('http://example.com', 'QRCode').warnings.length === 1)
  t.check('user name warning', readContent('https://bank.com@evil.example/x', 'QRCode').warnings[0].includes('evil.example'))
  t.check('punycode warning', readContent('https://аpple.com/', 'QRCode').warnings.some((w) => w.includes('letters outside')))
  t.check('shortener warning', readContent('https://bit.ly/x', 'QRCode').warnings.some((w) => w.includes('shortener')))
  t.check('ip warning', readContent('https://10.0.0.1/x', 'QRCode').warnings.some((w) => w.includes('IP')))

  c = readContent('javascript:alert(1)', 'QRCode')
  t.eq('script is text', [c.kind, c.action, c.warnings.length], ['text', null, 1])
  t.eq('sentence with a link is text', readContent('see https://example.com now', 'QRCode').kind, 'text')

  c = readContent('WIFI:T:WPA;S:My\\;Net\\\\;P:"a\\:b";H:true;;', 'QRCode')
  t.eq('wifi', [field(c, 'ssid'), field(c, 'password'), field(c, 'security'), field(c, 'hidden')], ['My;Net\\', 'a:b', 'WPA', 'Yes'])
  t.eq('wifi open has no password', field(readContent('WIFI:S:Cafe;;', 'QRCode'), 'password'), undefined)

  c = readContent('BEGIN:VCARD\r\nVERSION:3.0\r\nN:Müller;Ana;;Dr.;\r\nTEL;TYPE=CELL:+49 30\r\n 123\r\nEMAIL:a@b.co\r\nADR:;;1 Main St;Town;;123;US\r\nEND:VCARD', 'QRCode')
  t.eq('vcard name from N', field(c, 'name'), 'Dr. Ana Müller')
  t.eq('vcard folded line', field(c, 'phone'), '+49 30123')
  t.eq('vcard address', field(c, 'address'), '1 Main St, Town, 123, US')
  t.eq('vcard file name', c.action.filename, 'dr-ana-müller.vcf')
  t.eq('vcard 2.1 quoted-printable', field(readContent('BEGIN:VCARD\nVERSION:2.1\nFN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:J=C3=BCrgen\nEND:VCARD', 'QRCode'), 'name'), 'Jürgen')

  c = readContent('MECARD:N:Doe,John;TEL:555;EMAIL:j@d.co;;', 'QRCode')
  t.eq('mecard', [field(c, 'name'), field(c, 'phone')], ['John Doe', '555'])
  t.check('mecard to vcard', c.action.body.includes('N:Doe;John;;;\r\nFN:John Doe\r\nTEL:555'))

  c = readContent('mailto:a@b.co?subject=Hi%20there&body=x', 'QRCode')
  t.eq('mailto', [field(c, 'to'), field(c, 'subject'), c.action.href], ['a@b.co', 'Hi there', 'mailto:a@b.co?subject=Hi%20there&body=x'])
  t.eq('matmsg', field(readContent('MATMSG:TO:a@b.co;SUB:S;BODY:B;;', 'QRCode'), 'body'), 'B')
  t.eq('tel', readContent('tel:+1 (555) 01', 'QRCode').action.href, 'tel:+155501')
  t.eq('sms', readContent('SMSTO:+155:hello you', 'QRCode').action.href, 'sms:+155?body=hello%20you')
  t.eq('geo', readContent('geo:52.5,-13.4', 'QRCode').kind, 'place')

  c = readContent('BEGIN:VEVENT\nSUMMARY:Party\nDTSTART:20260314T093000Z\nEND:VEVENT', 'QRCode')
  t.eq('event', [field(c, 'summary'), field(c, 'start')], ['Party', '2026-03-14 09:30 UTC'])
  t.check('event is wrapped', c.action.body.startsWith('BEGIN:VCALENDAR'))

  c = readContent('otpauth://totp/Acme:me%40x.co?secret=ABC&issuer=Acme', 'QRCode')
  t.eq('otp', [field(c, 'issuer'), field(c, 'account'), field(c, 'secret')], ['Acme', 'me@x.co', 'ABC'])
  t.eq('product', readContent('9780306406157', 'EAN13').fields[1].value, 'ISBN (book)')
}
