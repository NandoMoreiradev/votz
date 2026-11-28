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
