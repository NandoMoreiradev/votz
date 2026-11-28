const test = require('node:test')
const assert = require('node:assert/strict')
const s = require('../src/profile-basics')

test('nomes dos botões e das abas', () => {
  assert.equal(s.PROFILE_ACTION_COPY.report, '+ Criar relato')
  assert.equal(s.PROFILE_ACTION_COPY.message, 'Mensagem')
  assert.equal(s.profileTabLabel('users', 'reports'), 'Relatos públicos')
  assert.equal(s.profileTabLabel('companies', 'reports'), 'Relatos recebidos')
  assert.equal(s.profileTabLabel('politicians', 'propostas'), 'Propostas')
})

test('números do cidadão: mesma ordem, singular e traço enquanto carrega', () => {
  const stats = s.citizenStats({ followersCount: 1, reputation: 41.6, _count: { reports: 12, votes: 1500 } }, 7)
  assert.deepEqual(stats.map((x) => [x.key, x.label, x.value]), [
    ['followers', 'Seguidor', '1'],
    ['posts', 'Publicações', '7'],
    ['reports', 'Relatos', '12'],
    ['supports', 'Apoios', (1500).toLocaleString('pt-BR')],
    ['reputation', 'Reputação', '42'],
  ])
  const loading = s.citizenStats({}, undefined)
  assert.equal(loading[0].label, 'Seguidores')
  assert.equal(loading[0].value, '0')
  assert.deepEqual(loading.slice(1).map((x) => x.value), ['—', '—', '—', '—'])
})

test('convite: link com o código de quem convida', () => {
  assert.equal(s.inviteUrl('u1'), 'https://votz.com.br/cadastro?convite=u1')
  assert.equal(s.inviteUrl('u1', 'http://localhost:5173/'), 'http://localhost:5173/cadastro?convite=u1')
  assert.equal(s.inviteUrl(null), 'https://votz.com.br/cadastro')
  assert.ok(s.inviteMessage('https://x/y').endsWith('Entre também: https://x/y'))
})
