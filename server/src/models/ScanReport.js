import mongoose from 'mongoose';

const roiSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    label: { type: String, default: 'Detection Area' },
    originX: { type: Number, required: true },
    originY: { type: Number, required: true },
    bbox: {
      x: Number,
      y: Number,
      width: Number,
      height: Number,
      xPct: Number,
      yPct: Number,
      wPct: Number,
      hPct: Number,
      centerXPct: Number,
      centerYPct: Number,
    },
    regionDescription: { type: String, required: true },
  },
  { _id: false }
);

const scanReportSchema = new mongoose.Schema(
  {
    patientId: { type: String, required: true, index: true },
    patientName: { type: String, required: true },
    fileName: { type: String, required: true },
    uploadStatus: { type: String, default: 'Successfully uploaded' },
    prediction: { type: String },
    confidence: { type: Number },
    tumorProbability: { type: Number },
    diagnosisStatus: { type: String, required: true },
    clinicalNote: { type: String, required: true },
    rois: { type: [roiSchema], default: [] },
    tumorConfidence: { type: Number, min: 0, max: 100, default: 85 },
    riskCategory: { type: String, default: 'High Tumor Confidence' },
    wellnessSteps: { type: [String], default: [] },
  },
  { timestamps: true }
);

const ScanReport = mongoose.model('ScanReport', scanReportSchema);

export default ScanReport;
