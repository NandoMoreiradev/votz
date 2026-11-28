const test = require('node:test')
const assert = require('node:assert/strict')
const { profileView, isProfileManager, PROFILE_TABS, REPORT_BLOCKED_REASON } = require('../src/profile-view')

const visitor = { userId: null }
const citizen = { userId: 'u1', messagingEnabled: true }
const actingAsPolitician = { userId: 'u1', activeContext: { type: 'POLITICIAN', id: 'p1' }, orgs: [{ type: 'POLITICIAN', id: 'p1' }] }
const managesPoliticianButPersonal = { userId: 'u1', activeContext: null, orgs: [{ type: 'POLITICIAN', id: 'p1' }] }
const actingAsCompany = { userId: 'u1', activeContext: { type: 'COMPANY', id: 'c1' }, orgs: [{ type: 'COMPANY', id: 'c1' }] }

test('dono do perfil de cidadão é a própria pessoa, atuando ou não como página', () => {
  assert.equal(isProfileManager({ kind: 'users', id: 'u1' }, citizen), true)
  assert.equal(isProfileManager({ kind: 'users', id: 'u1' }, actingAsPolitician), true)
  assert.equal(isProfileManager({ kind: 'users', id: 'u2' }, citizen), false)
  assert.equal(isProfileManager({ kind: 'users', id: 'u1' }, visitor), false)
})

test('dono da página institucional é quem está atuando como ela', () => {
  assert.equal(isProfileManager({ kind: 'politicians', id: 'p1' }, actingAsPolitician), true)
  assert.equal(isProfileManager({ kind: 'politicians', id: 'p1' }, managesPoliticianButPersonal), false)
  assert.equal(isProfileManager({ kind: 'entities', id: 'p1' }, actingAsPolitician), false, 'mesmo id, outro tipo')
  assert.equal(isProfileManager({ kind: 'companies', id: 'c1' }, actingAsCompany), true)
})

test('dono não segue nem manda mensagem para a própria página e pode editar', () => {
  const view = profileView({ kind: 'politicians', id: 'p1', verified: false, status: 'ATIVO' }, actingAsPolitician)
  assert.equal(view.isManager, true)
  assert.equal(view.showFollow, false)
  assert.equal(view.showMessage, false)
  assert.equal(view.showClaim, false)
  assert.equal(view.showEdit, true)
  assert.equal(view.showImageEdit, true)
  assert.equal(view.showOwnerShortcuts, true)
  assert.equal(view.showNewProposal, true)
  assert.equal(view.showSwitchPrompt, false)
})

test('quem administra a página mas está no perfil pessoal recebe o aviso para trocar', () => {
  const view = profileView({ kind: 'politicians', id: 'p1', status: 'ATIVO' }, managesPoliticianButPersonal)
  assert.equal(view.isManager, false)
  assert.equal(view.showSwitchPrompt, true)
  assert.equal(view.showEdit, false)
})

test('visitante segue (vai ao login), não manda mensagem nem reivindica', () => {
  const view = profileView({ kind: 'entities', id: 'e1', verified: false }, visitor)
  assert.equal(view.showFollow, true)
  assert.equal(view.showMessage, false)
  assert.equal(view.showClaim, false)
  assert.deepEqual(view.report, { visible: true, enabled: true, disabledReason: null })
})

test('reivindicar só para político e entidade não verificados', () => {
  assert.equal(profileView({ kind: 'politicians', id: 'p9', verified: false }, citizen).showClaim, true)
  assert.equal(profileView({ kind: 'entities', id: 'e1', verified: false }, citizen).showClaim, true)
  assert.equal(profileView({ kind: 'entities', id: 'e1', verified: true }, citizen).showClaim, false)
  assert.equal(profileView({ kind: 'companies', id: 'c9', verified: false }, citizen).showClaim, false)
  assert.equal(profileView({ kind: 'users', id: 'u2', verified: false }, citizen).showClaim, false)
})

test('relato para político fora do exercício fica desativado, com o motivo', () => {
  const ended = profileView({ kind: 'politicians', id: 'p9', status: 'ENCERRADO' }, citizen)
  assert.deepEqual(ended.report, { visible: true, enabled: false, disabledReason: REPORT_BLOCKED_REASON.ENCERRADO })
  assert.equal(ended.mandateEnded, true)
  const away = profileView({ kind: 'politicians', id: 'p9', status: 'AFASTADO' }, citizen)
  assert.equal(away.report.enabled, false)
  assert.equal(away.report.disabledReason, REPORT_BLOCKED_REASON.AFASTADO)
  assert.equal(profileView({ kind: 'politicians', id: 'p1', status: 'ENCERRADO' }, actingAsPolitician).showNewProposal, false)
  assert.equal(profileView({ kind: 'politicians', id: 'p9' }, citizen).report.enabled, true, 'sem situação conta como em exercício')
})

test('cidadão não recebe relato; mensagem direta depende do mensageiro ligado', () => {
  const view = profileView({ kind: 'users', id: 'u2' }, citizen)
  assert.equal(view.report.visible, false)
  assert.equal(view.showMessage, true)
  assert.equal(profileView({ kind: 'users', id: 'u2' }, { userId: 'u1', messagingEnabled: false }).showMessage, false)
  assert.equal(profileView({ kind: 'users', id: 'u1' }, citizen).showMessage, false, 'não manda mensagem para si')
  assert.equal(profileView({ kind: 'users', id: 'u1' }, citizen).showOwnerShortcuts, false)
})

test('página institucional recebe mensagem de quem está logado, mesmo sem o mensageiro de cidadãos', () => {
  assert.equal(profileView({ kind: 'companies', id: 'c9' }, { userId: 'u1', messagingEnabled: false }).showMessage, true)
})

test('abas: relatos primeiro nas páginas; empresa também publica', () => {
  assert.deepEqual(PROFILE_TABS.users, ['posts', 'reports'])
  assert.deepEqual(PROFILE_TABS.politicians, ['reports', 'posts', 'propostas', 'debates'])
  assert.deepEqual(PROFILE_TABS.entities, ['reports', 'posts'])
  assert.deepEqual(PROFILE_TABS.companies, ['reports', 'posts'])
})

const { rateTone, mandateProgress, periodToFrom, mandatometerTiles, commitmentTiles, commitmentFacts, MANDATOMETER_COPY } = require('../src/profile-view')

test('cor das taxas segue os mesmos cortes do web', () => {
  assert.equal(rateTone(70), 'positive')
  assert.equal(rateTone(69), 'warning')
  assert.equal(rateTone(40), 'warning')
  assert.equal(rateTone(39), 'action')
  assert.equal(rateTone(10, 'lowerIsBetter'), 'positive')
  assert.equal(rateTone(30, 'lowerIsBetter'), 'warning')
  assert.equal(rateTone(31, 'lowerIsBetter'), 'action')
})

test('progresso do mandato vai de 0 a 100', () => {
  const start = '2025-01-01T00:00:00Z'
  const end = '2029-01-01T00:00:00Z'
  assert.equal(mandateProgress(start, end, Date.parse('2024-06-01T00:00:00Z')), 0)
  assert.equal(mandateProgress(start, end, Date.parse('2027-01-01T00:00:00Z')), 50)
  assert.equal(mandateProgress(start, end, Date.parse('2030-01-01T00:00:00Z')), 100)
  assert.equal(mandateProgress('lixo', end), 0)
})

test('filtro de período vira a data de início', () => {
  const now = Date.parse('2026-11-28T12:00:00Z')
  assert.equal(periodToFrom(0, now), undefined)
  assert.equal(periodToFrom(30, now), '2026-10-29T12:00:00.000Z')
})

test('Mandatômetro: cinco números, com barra só em sem resposta e contestados', () => {
  const tiles = mandatometerTiles({ total: 10, resolved: 4, inProgress: 2, open: 3, disputed: 1 })
  assert.deepEqual(tiles.map((t) => [t.label, t.value]), [['Total', 10], ['Resolvidos', 4], ['Em andamento', 2], ['Sem resposta', 3], ['Contestados', 1]])
  assert.equal(tiles[3].pct, 30)
  assert.equal(tiles[4].pct, 10)
  assert.equal(mandatometerTiles(null)[3].pct, 0)
})

test('compromissos juntam desistência e abandono', () => {
  const tiles = commitmentTiles({ total: 8, fulfilled: 3, inProgress: 2, overdue: 1, withdrawn: 1, abandoned: 1 })
  assert.equal(tiles.at(-1).value, 2)
})

test('frases dos compromissos só aparecem quando têm base', () => {
  const metrics = { commitmentRate: 60, confirmedRate: 80, disputesUpheldRate: 25 }
  const c = { total: 5, fulfilled: 3, inProgress: 0, overdue: 0, withdrawn: 1, abandoned: 1 }
  assert.equal(commitmentFacts({ resolved: 4, disputesUpheld: 1, commitments: c }, metrics).length, 3)
  assert.deepEqual(commitmentFacts({ resolved: 0, disputesUpheld: 0, commitments: { ...c, inProgress: 5 } }, metrics), [])
  assert.deepEqual(commitmentFacts({ resolved: 4 }, null), [])
})

test('aviso de mandato encerrado cita o mês do fim', () => {
  assert.match(MANDATOMETER_COPY.endedBanner('2024-12-31T12:00:00Z'), /^Mandato encerrado em dez\. de 2024\./)
})
