export default function AnalysisReportCard({ analysis, isAnalyzing }) {
  if (isAnalyzing) {
    return (
      <section className="portal-card">
        <h2 className="card-title">Analysis Report</h2>
        <div className="diagnosis-pill diagnosis-pill--pending">
          Running AI Pathology Detection...
        </div>
        <p className="clinical-note">
          Inspecting uploaded brain scan. Report and localized coordinates will update once analysis finishes.
        </p>
        <div className="coordinates-box">
          <h3 className="coordinates-title">Localized Detection Coordinates</h3>
          <p className="coordinates-empty">Waiting for model output...</p>
        </div>
      </section>
    );
  }

  const diagnosisStatus =
    analysis?.diagnosisStatus || 'Pathology Detected (Refer to Specialist)';
  const clinicalNote =
    analysis?.clinicalNote || 'AI-assisted screening results under clinical review.';
  const rois = analysis?.rois || [];
  const isHealthy = analysis?.prediction === 'Healthy';

  return (
    <section className="portal-card">
      <h2 className="card-title">Analysis Report</h2>

      <div className={`diagnosis-pill ${isHealthy ? 'diagnosis-pill--healthy' : ''}`}>
        {diagnosisStatus}
      </div>

      <p className="clinical-note">{clinicalNote}</p>

      <div className="coordinates-box">
        <h3 className="coordinates-title">Localized Detection Coordinates</h3>
        {rois.length > 0 ? (
          <ul className="coordinates-list">
            {rois.map((roi) => (
              <li key={roi.id} className="coordinates-item">
                <div>
                  - <strong>ROI #{roi.id}:</strong> Origin ({roi.originX}, {roi.originY})
                </div>
                <div>- {roi.regionDescription}</div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="coordinates-empty">No suspicious tumor regions detected.</p>
        )}
      </div>
    </section>
  );
}
