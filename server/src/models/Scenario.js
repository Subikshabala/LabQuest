import mongoose from 'mongoose'

const diagnosticActionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    detail: { type: String, required: true },
    icon: { type: String, required: true },
    result: { type: String, required: true },
    feedback: { type: String, required: true },
  },
  { _id: false },
)

const logSchema = new mongoose.Schema(
  {
    time: { type: String, required: true },
    level: { type: String, required: true },
    message: { type: String, required: true },
  },
  { _id: false },
)

const scenarioSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    difficulty: { type: String, required: true },
    duration: { type: String, required: true },
    diagnosticActions: { type: [diagnosticActionSchema], required: true },
    initialLogs: { type: [logSchema], required: true },
  },
  { timestamps: true },
)

export default mongoose.models.Scenario ||
  mongoose.model('Scenario', scenarioSchema)
