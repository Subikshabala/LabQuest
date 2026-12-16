import { scenario as localScenario } from './scenario.js'

export class ApiError extends Error {
  constructor(message, code, status) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

async function request(path, options) {
  let response
  try {
    response = await fetch(`/api${path}`, options)
  } catch {
    throw new ApiError(
      'The LabQuest API is unreachable. Showing saved progress from this device.',
      'API_UNAVAILABLE',
    )
  }

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(
      body?.error?.message || 'The request could not be completed.',
      body?.error?.code || 'API_ERROR',
      response.status,
    )
  }
  return body
}

function normalizeScenario(item) {
  return {
    ...item,
    id: item._id || item.id,
    duration: item.duration?.replace(' minutes', ' min') || '5 min',
  }
}

export async function fetchScenarios() {
  try {
    const body = await request('/scenarios')
    return {
      scenarios: body.scenarios.map(normalizeScenario),
      storage: body.storage,
      warning: body.warning,
    }
  } catch (error) {
    if (error.code === 'API_UNAVAILABLE' || error.code === 'DATABASE_UNAVAILABLE') {
      return {
        scenarios: [normalizeScenario(localScenario)],
        storage: 'local',
        warning: error.message,
      }
    }
    throw error
  }
}

function normalizeAttempt(attempt) {
  return {
    ...attempt,
    completedAt: attempt.completedAt || attempt.createdAt,
  }
}

export async function fetchProgress() {
  const body = await request('/progress')
  return {
    results: body.attempts.map(normalizeAttempt),
    storage: body.storage,
  }
}

export async function evaluateAttempt(submission) {
  return request('/evaluate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(submission),
  })
}
