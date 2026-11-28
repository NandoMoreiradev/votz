const test = require('node:test')
const assert = require('node:assert/strict')
const s = require('../src/account-settings')

test('senha nova: mínimo de 8 caracteres e confirmação igual', () => {
  assert.match(s.newPasswordError('1234567', '1234567'), /pelo menos 8/)
  assert.equal(s.newPasswordError('12345678', '12345679'), 'A confirmação de senha não confere.')
  assert.equal(s.newPasswordError('12345678', '12345678'), null)
})

test('não perturbe: desligar apaga os dois horários; ligar usa 7h se não houver fim', () => {
  assert.deepEqual(s.quietHoursPatch(null, 6), { quietHoursStart: null, quietHoursEnd: null })
  assert.deepEqual(s.quietHoursPatch(22, null), { quietHoursStart: 22, quietHoursEnd: 7 })
  assert.deepEqual(s.quietHoursPatch(23, 6), { quietHoursStart: 23, quietHoursEnd: 6 })
})

test('CEP: máscara, URL e resposta da BrasilAPI', () => {
  assert.equal(s.maskCep('49010abc020'), '49010-020')
  assert.equal(s.maskCep('490'), '490')
  assert.equal(s.cepLookupUrl('49010-020'), 'https://brasilapi.com.br/api/cep/v2/49010020')
  assert.deepEqual(
    s.parseCepResponse('49010-020', { street: 'Rua A', neighborhood: 'Centro', city: 'Aracaju', state: 'SE', location: { coordinates: { latitude: '-10.9', longitude: '-37.0' } } }),
    { zipCode: '49010020', street: 'Rua A', neighborhood: 'Centro', city: 'Aracaju', state: 'SE', latitude: -10.9, longitude: -37 },
  )
  assert.deepEqual(s.parseCepResponse('49010020', {}), { zipCode: '49010020', street: '', neighborhood: '', city: '', state: '' })
})

test('preferências: cada opção tem chave, título e explicação, sem repetir chave', () => {
  const all = [...s.NOTIFICATION_CHANNEL_OPTIONS, ...s.NOTIFICATION_EVENT_OPTIONS, ...s.CIVIC_PRIVACY_OPTIONS]
  assert.equal(new Set(all.map((o) => o.key)).size, all.length)
  for (const o of all) assert.ok(o.title && o.hint)
})
