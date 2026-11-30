const test = require('node:test')
const assert = require('node:assert/strict')
const { formatReportProtocol, parseProtocolNumberQuery } = require('../src/report.js')

test('formatReportProtocol formats sequential numbers as VTZ-YYYY-NNNNNN and grows beyond 6 digits', () => {
  assert.equal(formatReportProtocol(1, '2026-11-30T12:00:00Z'), 'VTZ-2026-000001')
  assert.equal(formatReportProtocol(42, '2026-01-15T12:00:00Z'), 'VTZ-2026-000042')
  assert.equal(formatReportProtocol(1234567, '2027-05-01T12:00:00Z'), 'VTZ-2027-1234567')
  assert.equal(formatReportProtocol(null, null, 'abcdef12-3456-7890'), 'ABCDEF12')
})

test('parseProtocolNumberQuery extracts integer protocol from full, prefixed, or numeric queries', () => {
  assert.equal(parseProtocolNumberQuery('VTZ-2026-000042'), 42)
  assert.equal(parseProtocolNumberQuery('#VTZ-2026-000042'), 42)
  assert.equal(parseProtocolNumberQuery('vtz-2026-1234567'), 1234567)
  assert.equal(parseProtocolNumberQuery('#42'), 42)
  assert.equal(parseProtocolNumberQuery('000042'), 42)
  assert.equal(parseProtocolNumberQuery('buraco na rua'), null)
  assert.equal(parseProtocolNumberQuery(''), null)
  assert.equal(parseProtocolNumberQuery('0'), null)
})
