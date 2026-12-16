import mongoose from 'mongoose'
import Attempt from './models/Attempt.js'
import Scenario from './models/Scenario.js'
import { scenarios } from './data/scenarios.js'

const environment = process.env.NODE_ENV || 'development'
const connectionOptions = {
  serverSelectionTimeoutMS: 8000,
  bufferCommands: false,
}

export function isDatabaseConfigured() {
  return Boolean(process.env.MONGODB_URI?.trim())
}

export function isDatabaseAvailable() {
  return mongoose.connection.readyState === 1
}

function isConnectionError(error) {
  return (
    !isDatabaseAvailable() ||
    error.name === 'MongooseServerSelectionError' ||
    error.name === 'MongoNetworkError' ||
    error.name === 'MongoNetworkTimeoutError' ||
    error.name === 'MongoNotConnectedError' ||
    [6, 7, 89, 91].includes(error.code)
  )
}

async function useDatabase(operation) {
  if (!isDatabaseAvailable()) throw new DatabaseUnavailableError()
  try {
    return await operation()
  } catch (error) {
    if (isConnectionError(error)) throw new DatabaseUnavailableError()
    throw error
  }
}

export async function connectDatabase() {
  if (!isDatabaseConfigured()) {
    console.warn('MONGODB_URI is not configured; starting in local fallback mode.')
    return false
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, connectionOptions)
    await Promise.all(
      scenarios.map((scenario) =>
        Scenario.findOneAndUpdate(
          { _id: scenario._id },
          { $setOnInsert: scenario },
          { upsert: true, new: true, setDefaultsOnInsert: true },
        ),
      ),
    )
    console.info(`MongoDB connected (${environment}); database scenarios are ready.`)
    return true
  } catch (error) {
    console.error(`MongoDB connection or scenario initialization failed: ${error.message}`)
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch(() => {})
    }
    return false
  }
}

export function createMongoStore() {
  return {
    listScenarios() {
      return useDatabase(() => Scenario.find().sort({ _id: 1 }).lean())
    },
    getScenario(id) {
      return useDatabase(() => Scenario.findById(id).lean())
    },
    createAttempt(attempt) {
      return useDatabase(() => Attempt.create(attempt))
    },
    listAttempts() {
      return useDatabase(() => Attempt.find().sort({ createdAt: -1 }).lean())
    },
  }
}

export class DatabaseUnavailableError extends Error {
  constructor() {
    super('MongoDB is not currently available.')
    this.name = 'DatabaseUnavailableError'
  }
}

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected; API progress routes will use fallback handling.')
})

mongoose.connection.on('error', (error) => {
  console.error(`MongoDB connection error: ${error.message}`)
})
