import { test } from 'node:test'
import assert from 'node:assert/strict'
import dns from 'node:dns/promises'
import Fastify from 'fastify'
import { Agent, MockAgent } from 'undici'
import ogcqry from '../src/routes/ogcqry.mjs'

const publicIp = { address: '93.184.216.34', family: 4 }
const campusIp = { address: '140.112.69.112', family: 4 }
const path = '/wms?service=WMS&request=GetCapabilities'
const errorBody = '{"Error":"could not retrieve OGC capabilities from the requested url"}'

async function setup (t, resolve = async () => [publicIp]) {
  const logs = []
  const app = Fastify({ trustProxy: true, logger: {
    level: 'error', stream: { write: line => logs.push(JSON.parse(line)) }
  } })
  await app.register(ogcqry, { prefix: '/ogcquery' })
  const upstream = new MockAgent()
  upstream.disableNetConnect()
  t.after(async () => {
    await app.close()
    await upstream.close()
  })
  // The route creates a fresh Agent per hop. Intercept dispatch before any
  // socket is opened, counting even unexpected calls that would also give 502.
  const calls = []
  t.mock.method(Agent.prototype, 'dispatch', (opts, handler) => {
    calls.push(String(opts.origin) + opts.path)
    return upstream.get(String(opts.origin)).dispatch(opts, handler)
  })
  const lookup = t.mock.method(dns, 'lookup', resolve)
  const query = (url, options = {}) => app.inject({
    url: '/ogcquery/capability', query: { url, type: 'WMS' }, ...options
  })
  return { query, logs, calls, lookup, upstream }
}

function expectBlocked (res) {
  assert.equal(res.statusCode, 502)
  assert.equal(res.body, errorBody)
  assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
}

test('blocked targets never reach dispatch and invalid ports do not trigger DNS', async (t) => {
  const { query, calls, lookup } = await setup(t, async () => [publicIp, campusIp])
  for (const url of [
    'http://140.112.68.130/', 'http://140.112.65.37:5432/',
    'http://140.112.69.112/geoserver/ows', 'https://ecodata.odb.ntu.edu.tw:8443/',
    'http://1.1.1.1:25/', 'http://[2002:c0a8:426::]/', 'http://[2001::1]/',
    'https://[::ffff:140.112.69.112]/', 'http://localhost/'
  ]) expectBlocked(await query(url))
  assert.equal(lookup.mock.callCount(), 0)
  expectBlocked(await query('https://other.example/wms'))
  assert.equal(lookup.mock.callCount(), 1)
  assert.deepEqual(calls, [])
})

test('each redirect is checked before another dispatch, including same-host DNS changes', async (t) => {
  const { query, calls, upstream } = await setup(t, async host =>
    host === 'other.example' || calls.length ? [campusIp] : [publicIp])
  const origin = 'https://custom.example'
  for (const location of ['//140.112.69.112/wms', 'https://other.example/', '/next',
    'https://seaimage.oc.ntu.edu.tw:80/',
    'https://map.ntu.edu.tw/', 'https://map.ntu.edu.tw/geoNtuPublic/wms?request=GetMap']) {
    calls.length = 0
    upstream.get(origin).intercept({ path }).reply(302, '', { headers: { location } })
    expectBlocked(await query(origin + '/wms'))
    assert.deepEqual(calls, [origin + path])
  }
})

test('redirect to a non-default port is denied before a second DNS lookup', async (t) => {
  const { query, calls, lookup, upstream } = await setup(t)
  const origin = 'https://custom.example'
  upstream.get(origin).intercept({ path }).reply(302, '', {
    headers: { location: 'http://public.example:8080/' }
  })
  expectBlocked(await query(origin + '/wms'))
  assert.equal(lookup.mock.callCount(), 1)
  assert.deepEqual(calls, [origin + path])
})

test('custom public WMS can redirect to an approved campus name on the default port', async (t) => {
  const { query, calls, upstream } = await setup(t, async host =>
    host === 'seaimage.oc.ntu.edu.tw' ? [campusIp] : [publicIp])
  upstream.get('http://custom.example').intercept({ path }).reply(301, '', {
    headers: { location: 'https://SEAIMAGE.oc.ntu.edu.tw.:443/ows' }
  })
  upstream.get('https://seaimage.oc.ntu.edu.tw').intercept({ path: '/ows' }).reply(200,
    '<WMS_Capabilities><Capability><Layer><Name>temp</Name><BoundingBox CRS="EPSG:4326"/></Layer></Capability></WMS_Capabilities>')
  const res = await query('http://custom.example:80/wms')
  assert.equal(res.statusCode, 200)
  assert.deepEqual(res.json().layers, ['temp'])
  assert.deepEqual(calls, ['http://custom.example' + path, 'https://seaimage.oc.ntu.edu.tw/ows'])
})

test('direct and redirected campus requests always carry GetCapabilities parameters', async (t) => {
  const { query, upstream, calls } = await setup(t, async host =>
    host === 'map.ntu.edu.tw' ? [campusIp] : [publicIp])
  const origin = 'https://map.ntu.edu.tw'
  const endpoint = '/geoNtuPublic/wms'
  const campusPath = endpoint + '?service=WMS&request=GetCapabilities'
  upstream.get('https://custom.example').intercept({ path }).reply(302, '', {
    headers: { location: origin + endpoint + '#' }
  })
  upstream.get(origin).intercept({ path: campusPath }).reply(200,
    '<WMS_Capabilities><Capability><Layer><Name>campus</Name><BoundingBox CRS="EPSG:4326"/></Layer></Capability></WMS_Capabilities>').times(2)
  for (const url of [origin + endpoint + '?service=wms&version=1.3.0&request=GetCapabilities',
    'https://custom.example/wms']) {
    const res = await query(url)
    assert.equal(res.statusCode, 200)
    assert.deepEqual(res.json().layers, ['campus'])
  }
  assert.deepEqual(calls, [origin + campusPath, 'https://custom.example' + path, origin + campusPath])
})

test('rejection logs use a single validated X-Real-IP only from the local proxy', async (t) => {
  const { query, logs } = await setup(t)
  for (const [remoteAddress, realIp, expected] of [
    ['127.0.0.1', '203.0.113.9', '203.0.113.9'],
    ['::1', '2001:db8::1', '2001:db8::1'],
    ['127.0.0.1', '192.0.2.1, 192.0.2.2', '127.0.0.1'],
    ['127.0.0.1', undefined, '127.0.0.1'],
    ['192.0.2.9', '203.0.113.9', '192.0.2.9']
  ]) {
    const headers = { 'x-forwarded-for': '192.0.2.99' }
    if (realIp) headers['x-real-ip'] = realIp
    expectBlocked(await query('https://custom.example:8443/', { remoteAddress, headers }))
    const entry = logs.pop()
    assert.equal(entry.sourceIp, expected)
    assert.match(entry.reason, /^blocked-target:port-not-allowed/)
  }
})
