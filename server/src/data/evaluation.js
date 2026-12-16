export const diagnosisOptions = [
  {
    id: 'database-down',
    title: 'Database service is down',
    detail: 'The database process has stopped or is not accepting connections.',
  },
  {
    id: 'expired-credentials',
    title: 'Application credentials have expired',
    detail: 'The app can reach the database but is failing authentication.',
  },
  {
    id: 'network-issue',
    title: 'Network connectivity issue',
    detail: 'A routing, firewall, or host connectivity problem is blocking access.',
  },
  {
    id: 'connection-pool',
    title: 'Connection pool is exhausted',
    detail: 'The app has used all available connections and cannot open new ones.',
  },
]

const actionPoints = {
  'server-status': 10,
  credentials: 20,
  network: 10,
  restart: -15,
}

const usefulActions = new Set(['server-status', 'credentials', 'network'])
const explanation =
  'The application credentials expired, while the database service and network remained healthy. Refresh the application secret and rotate the database password together, then verify a new connection before restoring full traffic. Restarting the database would not fix an authentication failure.'

export function evaluateDiagnosis(diagnosis, completedActions) {
  const correctDiagnosis = diagnosis === 'expired-credentials'
  const helpfulActions = completedActions.filter((id) => usefulActions.has(id))
  const riskyActions = completedActions.filter((id) => id === 'restart')
  const score = Math.max(
    0,
    Math.min(
      100,
      (correctDiagnosis ? 60 : 0) +
        completedActions.reduce((total, id) => total + actionPoints[id], 0),
    ),
  )

  return {
    score,
    correctDiagnosis,
    correctDecisions: helpfulActions.length + Number(correctDiagnosis),
    incorrectDecisions: riskyActions.length + Number(!correctDiagnosis),
    diagnosis,
    completedActions,
    explanation,
    scenarioId: 'database-connection-failure',
  }
}

export function validateEvaluation(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be an object.'
  }
  if (body.scenarioId !== 'database-connection-failure') {
    return 'scenarioId must identify an available scenario.'
  }
  if (!diagnosisOptions.some((option) => option.id === body.diagnosis)) {
    return 'diagnosis must be one of the supported root-cause options.'
  }
  if (!Array.isArray(body.completedActions) || body.completedActions.length > 4) {
    return 'completedActions must be an array of up to four diagnostic action IDs.'
  }
  const validActions = new Set(Object.keys(actionPoints))
  if (
    body.completedActions.some(
      (action) => typeof action !== 'string' || !validActions.has(action),
    )
  ) {
    return 'completedActions contains an unsupported diagnostic action.'
  }
  if (new Set(body.completedActions).size !== body.completedActions.length) {
    return 'completedActions cannot contain duplicates.'
  }
  return null
}
