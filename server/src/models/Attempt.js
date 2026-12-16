import mongoose from 'mongoose'

const attemptSchema = new mongoose.Schema(
  {
    scenarioId: {
      type: String,
      ref: 'Scenario',
      required: true,
      index: true,
    },
    diagnosis: { type: String, required: true },
    completedActions: { type: [String], required: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    correctDiagnosis: { type: Boolean, required: true },
    correctDecisions: { type: Number, required: true, min: 0 },
    incorrectDecisions: { type: Number, required: true, min: 0 },
    explanation: { type: String, required: true },
  },
  { timestamps: true },
)

export default mongoose.models.Attempt || mongoose.model('Attempt', attemptSchema)
