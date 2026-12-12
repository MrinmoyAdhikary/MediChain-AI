import mongoose from 'mongoose';
import ScanReport from '../models/ScanReport.js';
import { runBrainTumorAnalysis } from '../services/brainTumorService.js';

export const DEFAULT_PORTAL_DATA = {
  patient: {
    name: 'Jordan',
    patientId: 'MC-8942',
    portalOnline: true,
  },
  scan: {
    fileName: 'Brain_Scan_Nov2026.jpg',
    uploadStatus: 'Successfully uploaded',
  },
  analysis: {
    diagnosisStatus: 'Pathology Detected (Refer to Specialist)',
    clinicalNote: 'AI-assisted screening results under clinical review.',
    rois: [
      {
        id: 1,
        label: 'Detection Area',
        originX: 38,
        originY: 78,
        regionDescription: 'Region detected at middle-right cerebrum.',
      },
    ],
  },
  assessment: {
    tumorConfidence: 85,
    riskCategory: 'High Tumor Confidence',
    wellnessSteps: [
      'Schedule neurology / radiology specialist consultation promptly',
      'Share DICOM / original CT series with your reviewing clinician',
      'Monitor and log any headache, vision, or balance symptoms',
    ],
  },
};

/**
 * Fetch the active patient health portal state.
 * Falls back to default portal data when MongoDB is not connected or empty.
 */
export async function getCurrentPortalData(req, res, next) {
  try {
    if (mongoose.connection.readyState === 1) {
      const latest = await ScanReport.findOne({ patientId: req.patient.patientId })
        .sort({ createdAt: -1 })
        .lean();

      if (latest) {
        return res.status(200).json({
          patient: {
            name: latest.patientName,
            patientId: latest.patientId,
            portalOnline: true,
          },
          scan: {
            fileName: latest.fileName,
            uploadStatus: latest.uploadStatus,
          },
          analysis: {
            prediction: latest.prediction,
            confidence: latest.confidence,
            tumorProbability: latest.tumorProbability,
            diagnosisStatus: latest.diagnosisStatus,
            clinicalNote: latest.clinicalNote,
            rois: latest.rois,
          },
          assessment: {
            tumorConfidence: latest.tumorConfidence,
            riskCategory: latest.riskCategory,
            wellnessSteps: latest.wellnessSteps,
          },
        });
      }
    }

    return res.status(200).json({
      ...DEFAULT_PORTAL_DATA,
      patient: { name: `${req.patient.firstName} ${req.patient.lastName}`, patientId: req.patient.patientId, portalOnline: true },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Run the TensorFlow brain tumor model on an uploaded scan image.
 */
export async function analyzeScan(req, res, next) {
  try {
    const { fileName, imageBase64 } = req.body || {};

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400);
      throw new Error('Please provide an imageBase64 payload to analyze.');
    }

    const inferenceResult = await runBrainTumorAnalysis({
      fileName: fileName || 'uploaded_scan.png',
      imageBase64,
    });

    if (mongoose.connection.readyState === 1) {
      await ScanReport.create({
        patientId: req.patient.patientId,
        patientName: `${req.patient.firstName} ${req.patient.lastName}`,
        fileName: inferenceResult.scan.fileName,
        uploadStatus: inferenceResult.scan.uploadStatus,
        prediction: inferenceResult.analysis.prediction,
        confidence: inferenceResult.analysis.confidence,
        tumorProbability: inferenceResult.analysis.tumorProbability,
        diagnosisStatus: inferenceResult.analysis.diagnosisStatus,
        clinicalNote: inferenceResult.analysis.clinicalNote,
        rois: inferenceResult.analysis.rois,
        tumorConfidence: inferenceResult.assessment.tumorConfidence,
        riskCategory: inferenceResult.assessment.riskCategory,
        wellnessSteps: inferenceResult.assessment.wellnessSteps,
      });
    }

    return res.status(200).json({
      patient: { name: `${req.patient.firstName} ${req.patient.lastName}`, patientId: req.patient.patientId, portalOnline: true },
      ...inferenceResult,
    });
  } catch (error) {
    return next(error);
  }
}
