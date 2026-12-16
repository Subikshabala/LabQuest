import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'node:http'
import { createApp } from '../src/app.js'
import { DatabaseUnavailableError } from '../src/database.js'
import { scenarios } from '../src/data/scenarios.js'

const attempts = []
let available = true
const store = {
  async listScenarios() {
    if (!available) throw new DatabaseUnavailableError()
    return scenarios
  },
  async getScenario(id) {
    if (!available) throw new DatabaseUnavailableError()
    return scenarios.find((scenario) => scenario._id === id) || null
  },
  async createAttempt(attempt) {
    if (!available) throw new DatabaseUnavailableError()
    const saved = { ...attempt, _id: `attempt-${attempts.length + 1}`, createdAt: new Date() }
    attempts.unshift(saved)
    return saved
  },
  async listAttempts() {
    if (!available) throw new DatabaseUnavailableError()
    return attempts
  },
}

const server = createServer(createApp(store))
let baseUrl

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  )
})

const validSubmission = {
  scenarioId: 'database-connection-failure',
  diagnosis: 'expired-credentials',
  completedActions: ['server-status', 'credentials', 'network'],
}

test('GET /api/scenarios returns the available scenario', async () => {
  const response = await fetch(`${baseUrl}/api/scenarios`)
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.scenarios[0]._id, validSubmission.scenarioId)
})

test('GET /api/scenarios/:id returns one scenario and 404 for unknown IDs', async () => {
  const response = await fetch(`${baseUrl}/api/scenarios/${validSubmission.scenarioId}`)
  assert.equal(response.status, 200)
  assert.equal((await response.json()).scenario.title, 'Database Connection Failure')
  const missing = await fetch(`${baseUrl}/api/scenarios/not-a-scenario`)
  assert.equal(missing.status, 404)
})

test('POST /api/evaluate validates and scores on the server, saving the attempt', async () => {
  const response = await fetch(`${baseUrl}/api/evaluate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validSubmission),
  })
  const body = await response.json()
  assert.equal(response.status, 201)
  assert.equal(body.result.score, 100)
  assert.equal(body.storage, 'mongodb')
  assert.equal(attempts.length, 1)

  const invalid = await fetch(`${baseUrl}/api/evaluate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...validSubmission, completedActions: ['unknown-action'] }),
  })
  assert.equal(invalid.status, 400)
})

test('GET and POST /api/progress retrieve and persist attempts', async () => {
  const create = await fetch(`${baseUrl}/api/progress`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...validSubmission, diagnosis: 'database-down' }),
  })
  assert.equal(create.status, 201)
  assert.equal((await create.json()).attempt.score, 40)

  const response = await fetch(`${baseUrl}/api/progress`)
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.attempts.length, 2)
  assert.equal(body.summary.averageScore, 70)
})

test('progress reports database unavailability while scenarios stay available', async () => {
  available = false
  const savedAttemptCount = attempts.length
  const progress = await fetch(`${baseUrl}/api/progress`)
  assert.equal(progress.status, 503)
  assert.equal((await progress.json()).error.code, 'DATABASE_UNAVAILABLE')

  const list = await fetch(`${baseUrl}/api/scenarios`)
  assert.equal(list.status, 200)
  const scenariosBody = await list.json()
  assert.equal(scenariosBody.storage, 'local')
  assert.equal(scenariosBody.scenarios[0]._id, validSubmission.scenarioId)

  const singleScenario = await fetch(
    `${baseUrl}/api/scenarios/${validSubmission.scenarioId}`,
  )
  assert.equal(singleScenario.status, 200)
  assert.equal((await singleScenario.json()).storage, 'local')

  const evaluation = await fetch(`${baseUrl}/api/evaluate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validSubmission),
  })
  assert.equal(evaluation.status, 201)
  const evaluated = await evaluation.json()
  assert.equal(evaluated.result.score, 100)
  assert.equal(evaluated.storage, 'local')
  assert.match(evaluated.warning, /MongoDB is unavailable/)
  assert.equal(attempts.length, savedAttemptCount)

  available = true
})
