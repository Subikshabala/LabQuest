import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'
import { connectDatabase, createMongoStore, isDatabaseAvailable } from './database.js'

const serverDirectory = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(serverDirectory, '../.env') })

const store = createMongoStore()
store.databaseAvailable = isDatabaseAvailable

await connectDatabase()

const port = Number(process.env.PORT) || 5000
const server = createApp(store).listen(port, () => {
  console.info(`LabQuest API listening on port ${port}.`)
})

function shutdown() {
  server.close(() => {
    import('mongoose').then(({ default: mongoose }) => mongoose.disconnect()).finally(() => process.exit(0))
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
