import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { test } from 'node:test'

/**
 * Runs the real bridge with `fetch` replaced: the endpoint is compiled in, so the stub is
 * preloaded into the child. Each request takes the next canned response.
 */
function run(responses, lines) {
  const stub = `
    const queue = ${JSON.stringify(responses)}
    globalThis.fetch = async () => {
      const next = queue.shift()
      if (!next) throw new Error('unexpected request')
      return new Response(next.body, { status: next.status })
    }`
  const child = spawn(
    process.execPath,
    ['--import', `data:text/javascript,${encodeURIComponent(stub)}`, new URL('../bin/rooquiz-mcp.mjs', import.meta.url).pathname],
    { env: { ...process.env, ROOQUIZ_TOKEN: 'test-token' } }
  )
  return new Promise((resolve, reject) => {
    let out = ''
    let sent = 0
    const next = () => (sent < lines.length ? child.stdin.write(`${lines[sent++]}\n`) : child.stdin.end())
    // One at a time, so the state left by one reply is what the next message sees.
    child.stdout.on('data', chunk => {
      out += chunk
      next()
    })
    const timer = setTimeout(() => child.kill(), 5000)
    child.on('error', reject)
    child.on('close', code => {
      clearTimeout(timer)
      resolve({ code, replies: out.trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) })
    })
    next()
  })
}

const list = id => JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/list' })
const ok = id => ({ status: 200, body: JSON.stringify({ jsonrpc: '2.0', id, result: { tools: ['live'] } }) })

test('answers a request whose upstream body is empty', async () => {
  const { replies } = await run([{ status: 200, body: '' }], [list(1)])
  assert.equal(replies[0].id, 1)
  assert.equal(replies[0].error.code, -32603)
})

test('answers a request whose upstream body is not JSON-RPC', async () => {
  const { replies } = await run([{ status: 500, body: '{"errors":[]}' }], [list(1)])
  assert.equal(replies[0].id, 1)
  assert.equal(replies[0].error.code, -32603)
})

test('keeps using the token after a 403 that did not come from the server', async () => {
  const { replies } = await run([{ status: 403, body: '<html>blocked</html>' }, ok(2)], [list(1), list(2)])
  assert.equal(replies[0].error.code, -32603)
  assert.deepEqual(replies[1].result.tools, ['live'])
})

test('falls back to preview mode once the server refuses the token', async () => {
  const refused = { status: 401, body: JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32001, message: 'no' } }) }
  const { replies } = await run([refused], [list(1), list(2)])
  assert.ok(replies[0].result.tools.length > 0)
  assert.ok(replies[1].result.tools.length > 0)
})

test('survives a line that is not a message', async () => {
  const { code, replies } = await run([ok(1)], ['null', list(1)])
  assert.equal(replies[0].error.code, -32600)
  assert.deepEqual(replies[1].result.tools, ['live'])
  assert.equal(code, 0)
})
