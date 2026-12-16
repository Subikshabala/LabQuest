const actionPoints = {
  'server-status': 10,
  credentials: 20,
  network: 10,
  restart: -15,
}

const usefulActions = new Set(['server-status', 'credentials', 'network'])
const rootCause = 'expired-credentials'

export function evaluateDiagnosis(diagnosis, completedActions) {
  const correctDiagnosis = diagnosis === rootCause
  const helpfulActions = completedActions.filter((id) => usefulActions.has(id))
  const riskyActions = completedActions.filter((id) => id === 'restart')
  const score = Math.max(
    0,
    Math.min(
      100,
      (correctDiagnosis ? 60 : 0) +
        completedActions.reduce((total, id) => total + (actionPoints[id] || 0), 0),
    ),
  )

  return {
    score,
    correctDiagnosis,
    correctDecisions: helpfulActions.length + (correctDiagnosis ? 1 : 0),
    incorrectDecisions: riskyActions.length + (correctDiagnosis ? 0 : 1),
    diagnosis,
    completedActions,
    explanation:
      'The application credentials expired, while the database service and network remained healthy. Refresh the application secret and rotate the database password together, then verify a new connection before restoring full traffic. Restarting the database would not fix an authentication failure.',
    completedAt: new Date().toISOString(),
    scenarioId: 'database-connection-failure',
  }
}
