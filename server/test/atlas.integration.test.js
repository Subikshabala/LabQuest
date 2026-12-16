import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'node:http'
import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const serverDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
)
dotenv.config({ path: path.join(serverDirectory, '.env') })

const atlasConfigured =
  process.env.LABQUEST_RUN_ATLAS_INTEGRATION === '1' &&
  Boolean(process.env.MONGODB_URI?.trim())
const atlasSkipReason = process.env.LABQUEST_RUN_ATLAS_INTEGRATION === '1'
  ? 'MONGODB_URI is not configured'
  : 'Set LABQUEST_RUN_ATLAS_INTEGRATION=1 to run the Atlas integration test'
let server
let baseUrl
let mongoose
let Attempt
let savedAttemptId

before(async () => {
  if (!atlasConfigured) return

  const database = await import('../src/database.js')
  const connected = await database.connectDatabase()
  assert.equal(connected, true, 'MongoDB Atlas connection should succeed')
  const models = await import('../src/models/Attempt.js')
  Attempt = models.default
  const app = (await import('../src/app.js')).createApp(database.createMongoStore())
  server = createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
  mongoose = (await import('mongoose')).default
})

after(async () => {
  if (savedAttemptId && Attempt) await Attempt.deleteOne({ _id: savedAttemptId })
  if (server?.listening) await new Promise((resolve) => server.close(resolve))
  if (mongoose?.connection.readyState) await mongoose.disconnect()
})

test('Atlas stores an evaluated attempt and progress API retrieves it', {
  skip: atlasConfigured ? false : atlasSkipReason,
}, async () => {
  const scenarios = await fetch(`${baseUrl}/api/scenarios`)
  assert.equal(scenarios.status, 200)
  assert.equal((await scenarios.json()).storage, 'mongodb')

  const submission = {
    scenarioId: 'database-connection-failure',
    diagnosis: 'expired-credentials',
    completedActions: ['server-status', 'credentials', 'network'],
  }
  const created = await fetch(`${baseUrl}/api/progress`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(submission),
  })
  assert.equal(created.status, 201)
  const saved = await created.json()
  assert.equal(saved.attempt.score, 100)
  savedAttemptId = saved.attempt._id

  const progress = await fetch(`${baseUrl}/api/progress`)
  assert.equal(progress.status, 200)
  const body = await progress.json()
  assert.ok(body.attempts.some((attempt) => attempt._id === saved.attempt._id))

})
