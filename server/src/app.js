import express from 'express'
import { diagnosisOptions, evaluateDiagnosis, validateEvaluation } from './data/evaluation.js'
import { DatabaseUnavailableError } from './database.js'
import { getScenarioById, scenarios } from './data/scenarios.js'

export function createApp(store) {
  const app = express()
  app.use(express.json({ limit: '20kb' }))

  app.get('/api/scenarios', async (request, response, next) => {
    try {
      const databaseScenarios = await store.listScenarios()
      response.json({ scenarios: databaseScenarios, storage: 'mongodb' })
    } catch (error) {
      if (!(error instanceof DatabaseUnavailableError)) return next(error)
      response.json({
        scenarios,
        storage: 'local',
        warning: 'MongoDB is unavailable; built-in scenario data is being used.',
      })
    }
  })

  app.get('/api/scenarios/:id', async (request, response, next) => {
    try {
      const scenario = await store.getScenario(request.params.id)
      if (!scenario) {
        return response.status(404).json({
          error: { code: 'SCENARIO_NOT_FOUND', message: 'Scenario not found.' },
        })
      }
      response.json({ scenario, storage: 'mongodb' })
    } catch (error) {
      if (!(error instanceof DatabaseUnavailableError)) return next(error)
      const scenario = getScenarioById(request.params.id)
      if (!scenario) {
        return response.status(404).json({
          error: { code: 'SCENARIO_NOT_FOUND', message: 'Scenario not found.' },
        })
      }
      response.json({
        scenario,
        storage: 'local',
        warning: 'MongoDB is unavailable; built-in scenario data is being used.',
      })
    }
  })

  app.post(['/api/evaluate', '/api/progress'], async (request, response, next) => {
    const validationError = validateEvaluation(request.body)
    if (validationError) {
      return response.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: validationError },
      })
    }

    try {
      const result = evaluateDiagnosis(
        request.body.diagnosis,
        request.body.completedActions,
      )
      if (request.path === '/api/evaluate') {
        let attempt
        let storage = 'local'
        try {
          attempt = await store.createAttempt(result)
          storage = 'mongodb'
        } catch (error) {
          if (!(error instanceof DatabaseUnavailableError)) throw error
        }
        return response.status(201).json({
          result: { ...result, completedAt: attempt?.createdAt || new Date() },
          storage,
          ...(storage === 'local' && {
            warning: 'MongoDB is unavailable; save this result on this device.',
          }),
        })
      }

      const attempt = await store.createAttempt(result)
      return response.status(201).json({ attempt, storage: 'mongodb' })
    } catch (error) {
      if (error instanceof DatabaseUnavailableError) {
        return response.status(503).json({
          error: {
            code: 'DATABASE_UNAVAILABLE',
            message: 'Progress could not be saved to MongoDB.',
          },
        })
      }
      return next(error)
    }
  })

  app.get('/api/progress', async (request, response, next) => {
    try {
      const attempts = await store.listAttempts()
      const scores = attempts.map((attempt) => attempt.score)
      response.json({
        attempts,
        summary: {
          scenariosCompleted: attempts.length,
          averageScore: scores.length
            ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
            : 0,
        },
        storage: 'mongodb',
      })
    } catch (error) {
      if (error instanceof DatabaseUnavailableError) {
        return response.status(503).json({
          error: {
            code: 'DATABASE_UNAVAILABLE',
            message: 'Progress is unavailable from MongoDB.',
          },
        })
      }
      return next(error)
    }
  })

  app.get('/api/health', (request, response) => {
    response.json({ status: 'ok', database: store.databaseAvailable?.() ? 'connected' : 'unavailable' })
  })

  app.use((error, request, response, next) => {
    if (response.headersSent) return next(error)
    if (error instanceof SyntaxError && 'body' in error) {
      return response.status(400).json({
        error: { code: 'INVALID_JSON', message: 'Request body must contain valid JSON.' },
      })
    }
    console.error(`API request failed: ${error.message}`)
    response.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'The request could not be completed.' },
    })
  })

  return app
}

export { diagnosisOptions }
