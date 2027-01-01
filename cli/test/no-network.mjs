/** Loaded into every tested process: a connection or a name lookup ends the process with an error. */
import dns from 'node:dns'
import net from 'node:net'

const refuse = (what) => () => {
  process.stderr.write(`NETWORK: ${what}\n`)
  process.exit(99)
}
net.Socket.prototype.connect = refuse('connect')
dns.lookup = refuse('lookup')
dns.promises.lookup = refuse('lookup')
