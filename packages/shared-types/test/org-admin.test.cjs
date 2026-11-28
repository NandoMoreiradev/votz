const test = require('node:test')
const assert = require('node:assert/strict')
const s = require('../src/org-admin')

test('imagem do perfil: destino por tipo de página e validação', () => {
  assert.deepEqual(s.profileImageTarget('entities', 'photo'), { uploadPath: '/storage/upload/entity-logo', field: 'logoUrl' })
  assert.deepEqual(s.profileImageTarget('politicians', 'photo'), { uploadPath: '/storage/upload/avatar', field: 'avatarUrl' })
  assert.deepEqual(s.profileImageTarget('companies', 'cover'), { uploadPath: '/storage/upload/cover', field: 'coverUrl' })
  assert.equal(s.PROFILE_IMAGE_COPY.changePhoto('companies'), 'Alterar logomarca')
  assert.equal(s.PROFILE_IMAGE_COPY.changePhoto('politicians'), 'Alterar foto')
  assert.equal(s.profileImageError('image/gif', 10, 'photo'), s.PROFILE_IMAGE_COPY.badType)
  assert.match(s.profileImageError('image/png', 6 * 1024 * 1024, 'cover'), /5 MB/)
  assert.equal(s.profileImageError('image/webp', 1024, 'cover'), null)
})

const politician = {
  name: 'Ana Souza', office: 'Vereadora', electoralZone: '1', state: 'SE', city: 'Aracaju',
  termStart: '2025-01-01T00:00:00.000Z', termEnd: '2028-12-31T00:00:00.000Z', party: { id: 'p1' }, website: null,
}

test('edição do político: manda só o que mudou', () => {
  const form = s.politicianEditForm(politician)
  assert.deepEqual(s.politicianEditPayload(politician, form), {})
  const changed = { ...form, state: 'ba', website: 'https://ana.br', partyId: 'p2', avatarUrl: 'https://img/1.png' }
  assert.deepEqual(s.politicianEditPayload(politician, changed), { state: 'BA', website: 'https://ana.br', partyId: 'p2', avatarUrl: 'https://img/1.png' })
})

test('edição do político: datas e estado inválidos', () => {
  const form = s.politicianEditForm(politician)
  assert.equal(s.politicianEditError(form), null)
  assert.match(s.politicianEditError({ ...form, termEnd: '2024-12-31' }), /depois do início/)
  assert.match(s.politicianEditError({ ...form, termStart: '2025-02-30' }), /AAAA-MM-DD/)
  assert.match(s.politicianEditError({ ...form, state: 'Sergipe' }), /2 letras/)
  assert.match(s.politicianEditError({ ...form, name: ' ' }), /nome/)
})

test('edição da entidade: prazos válidos sempre vão; campos iguais não', () => {
  const entity = { legalName: 'Prefeitura de Aracaju', type: 'CITY_HALL', city: 'Aracaju', state: 'SE', website: null, slaHours: { HEALTH: 24 } }
  const form = s.entityEditForm(entity)
  assert.deepEqual(form.slaHours, { HEALTH: '24' })
  assert.deepEqual(s.entityEditPayload(entity, form), { slaHours: { HEALTH: 24 } })
  const changed = { ...form, type: 'OTHER', slaHours: { HEALTH: '12', SAFETY: 'x', OTHER: '0', HOUSING: '99999' } }
  assert.deepEqual(s.entityEditPayload(entity, changed), { type: 'OTHER', slaHours: { HEALTH: 12 } })
  assert.equal(s.entityEditError({ ...form, legalName: '' }), 'Escreva a razão social.')
})

test('reivindicar: corpo do pedido e arquivos aceitos', () => {
  assert.deepEqual(s.claimRequestBody('politicians', 'x1', { selfieWithId: 'k1', secondDoc: null }, '  '), {
    type: 'POLITICIAN', claimTargetId: 'x1', payload: { documents: { selfieWithId: 'k1' } }, note: undefined,
  })
  assert.equal(s.claimRequestBody('entities', 'e1', { selfieWithId: 'k1', secondDoc: 'k2' }, 'Sou o secretário').type, 'ENTITY')
  assert.equal(s.claimDocError('application/pdf', 1024), null)
  assert.match(s.claimDocError('application/pdf', 11 * 1024 * 1024), /10 MB/)
  assert.match(s.claimDocError('text/plain', 10), /PDF/)
})

test('troca de perfil e atalhos do dono', () => {
  assert.equal(s.ORG_SWITCH_COPY.prompt('politicians', 'Ana'), 'Para responder ou criar propostas como Ana, troque de perfil.')
  assert.deepEqual(s.ownerShortcuts('politicians', { showOwnerShortcuts: true, showNewProposal: true }), ['new-proposal'])
  assert.deepEqual(s.ownerShortcuts('politicians', { showOwnerShortcuts: true, showNewProposal: false }), [])
  assert.deepEqual(s.ownerShortcuts('entities', { showOwnerShortcuts: true, showNewProposal: false }), ['entity-sla'])
  assert.deepEqual(s.ownerShortcuts('entities', { showOwnerShortcuts: false, showNewProposal: false }), [])
})
