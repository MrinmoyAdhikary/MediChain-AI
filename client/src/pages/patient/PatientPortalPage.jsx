import { useEffect, useState } from 'react';
import TopNavbar from '../../components/layout/TopNavbar.jsx';
import ScanUploadCard from '../../components/portal/ScanUploadCard.jsx';
import AnalysisReportCard from '../../components/portal/AnalysisReportCard.jsx';
import RadiologistViewportCard from '../../components/portal/RadiologistViewportCard.jsx';
import TumorConfidenceCard from '../../components/portal/TumorConfidenceCard.jsx';
import { apiRequest } from '../../services/api.js';

const INITIAL_PORTAL_DATA = {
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

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });
}

export default function PatientPortalPage({ session, onSignOut }) {
  const [portalData, setPortalData] = useState(INITIAL_PORTAL_DATA);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [showInteractiveOverlay, setShowInteractiveOverlay] = useState(true);

  useEffect(() => {
    let isMounted = true;

    apiRequest('/scans/current')
      .then((data) => {
        if (isMounted && data) {
          setPortalData(data);
        }
      })
      .catch((error) => {
        if (
          error.status === 401 ||
          error.status === 403 ||
          error.message.includes('session has expired') ||
          error.message.includes('Authentication is required')
        ) {
          onSignOut();
        }
        // Keep initial portal view when backend is offline
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleFileSelect(file) {
    setUploadError('');
    setIsAnalyzing(true);

    try {
      const imageBase64 = await readFileAsDataUrl(file);

      // Step 1: Display only the newly uploaded original scan while detection runs
      setPortalData((prev) => ({
        ...prev,
        scan: {
          fileName: file.name,
          uploadStatus: 'Image uploaded — running detection...',
          previewUrl: imageBase64,
        },
      }));

      // Step 2: Wait for model inference, then update all result panels together
      const result = await apiRequest('/scans/analyze', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          imageBase64,
        }),
      });

      setPortalData(result);
    } catch (error) {
      setUploadError(
        error.message ||
          'Could not reach the backend AI server. Make sure the server is running on port 5000.'
      );
      setPortalData((prev) => ({
        ...prev,
        scan: {
          ...prev.scan,
          uploadStatus: 'Analysis failed — check server connection',
        },
      }));
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <div className="portal-shell">
      <TopNavbar patient={portalData.patient} onSignOut={onSignOut} />

      <main className="portal-main">
        <div className="portal-grid">
          <div className="portal-column portal-column--left">
            <ScanUploadCard
              fileName={portalData.scan.fileName}
              uploadStatus={portalData.scan.uploadStatus}
              isAnalyzing={isAnalyzing}
              errorMessage={uploadError}
              onFileSelect={handleFileSelect}
            />
            <AnalysisReportCard analysis={portalData.analysis} isAnalyzing={isAnalyzing} />
          </div>

          <div className="portal-column portal-column--right">
            <RadiologistViewportCard
              scan={portalData.scan}
              analysis={portalData.analysis}
              isAnalyzing={isAnalyzing}
              showInteractiveOverlay={showInteractiveOverlay}
              onToggleOverlay={() => setShowInteractiveOverlay((prev) => !prev)}
            />
            <TumorConfidenceCard assessment={portalData.assessment} isAnalyzing={isAnalyzing} />
          </div>
        </div>
      </main>
    </div>
  );
}
