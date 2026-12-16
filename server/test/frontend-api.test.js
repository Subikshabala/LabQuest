import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { ApiError, evaluateAttempt, fetchProgress, fetchScenarios } from '../../client/src/data/api.js'
import { readProgress, saveProgress } from '../../client/src/data/progress.js'

const originalFetch = globalThis.fetch
const originalWindow = globalThis.window

afterEach(() => {
  globalThis.fetch = originalFetch
  if (originalWindow === undefined) delete globalThis.window
  else globalThis.window = originalWindow
})

test('frontend scenario client maps API records and handles database fallback', async () => {
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      scenarios: [{ _id: 'database-connection-failure', title: 'Database Connection Failure', duration: '5 minutes' }],
      storage: 'local',
      warning: 'MongoDB is unavailable.',
    }),
  })

  const response = await fetchScenarios()
  assert.equal(response.scenarios[0].id, 'database-connection-failure')
  assert.equal(response.scenarios[0].duration, '5 min')
  assert.equal(response.storage, 'local')
})

test('frontend evaluation submits diagnosis and action IDs without client-side scoring', async () => {
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return {
      ok: true,
      json: async () => ({ result: { score: 100 }, storage: 'mongodb' }),
    }
  }

  await evaluateAttempt({
    scenarioId: 'database-connection-failure',
    diagnosis: 'expired-credentials',
    completedActions: ['credentials'],
  })

  assert.equal(request.url, '/api/evaluate')
  assert.equal(request.options.method, 'POST')
  assert.deepEqual(JSON.parse(request.options.body), {
    scenarioId: 'database-connection-failure',
    diagnosis: 'expired-credentials',
    completedActions: ['credentials'],
  })
})

test('frontend progress API exposes unavailable storage for the localStorage fallback', async () => {
  globalThis.fetch = async () => ({
    ok: false,
    status: 503,
    json: async () => ({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'Progress is unavailable.' },
    }),
  })

  await assert.rejects(fetchProgress, (error) => {
    assert.ok(error instanceof ApiError)
    assert.equal(error.code, 'DATABASE_UNAVAILABLE')
    return true
  })

  const values = new Map()
  globalThis.window = {
    localStorage: {
      getItem: (key) => values.get(key) || null,
      setItem: (key, value) => values.set(key, value),
    },
  }
  saveProgress({ results: [{ score: 100 }] })
  assert.deepEqual(readProgress(), { results: [{ score: 100 }] })
})

test('frontend saves a server-evaluated local result for retrieval after reload', async () => {
  const result = {
    score: 100,
    diagnosis: 'expired-credentials',
    completedActions: ['server-status', 'credentials', 'network'],
    completedAt: '2026-12-16T08:00:00.000Z',
  }
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ result, storage: 'local' }),
  })

  const response = await evaluateAttempt({
    scenarioId: 'database-connection-failure',
    diagnosis: 'expired-credentials',
    completedActions: ['server-status', 'credentials', 'network'],
  })
  const values = new Map()
  globalThis.window = {
    localStorage: {
      getItem: (key) => values.get(key) || null,
      setItem: (key, value) => values.set(key, value),
    },
  }

  saveProgress({ results: [response.result] })
  assert.equal(response.storage, 'local')
  assert.deepEqual(readProgress(), { results: [result] })
})
