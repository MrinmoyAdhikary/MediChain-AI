export default function TumorConfidenceCard({ assessment, isAnalyzing }) {
  if (isAnalyzing) {
    return (
      <section className="portal-card">
        <h2 className="card-title">Tumor Confidence Meter</h2>
        <div className="assessment-pending">
          Calculating tumor confidence and clinical next steps from your uploaded scan...
        </div>
      </section>
    );
  }

  const tumorConfidence = assessment?.tumorConfidence ?? 85;
  const riskCategory = assessment?.riskCategory || 'High Tumor Confidence';
  const wellnessSteps = assessment?.wellnessSteps || [];

  const isHighConfidence = tumorConfidence >= 75;
  const isModerateConfidence = tumorConfidence >= 50 && tumorConfidence < 75;

  const radius = 86;
  const arcLength = Math.PI * radius;
  const clampedRatio = Math.max(0, Math.min(1, tumorConfidence / 100));
  const dashOffset = arcLength * (1 - clampedRatio);

  const riskClassName = isHighConfidence
    ? 'gauge-risk-label--elevated'
    : isModerateConfidence
      ? 'gauge-risk-label--moderate'
      : '';

  return (
    <section className="portal-card">
      <h2 className="card-title">Tumor Confidence Meter</h2>

      <div className="confidence-grid">
        <div className="gauge-column">
          <div className="gauge-wrapper">
            <svg
              viewBox="0 0 220 128"
              className="gauge-svg"
              aria-label={`Tumor Confidence ${tumorConfidence}%`}
            >
              <defs>
                <linearGradient id="tumorGaugeGradient" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="35%" stopColor="#22c55e" />
                  <stop offset="60%" stopColor="#facc15" />
                  <stop offset="82%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="#ef4444" />
                </linearGradient>
              </defs>

              <path
                d="M 24 106 A 86 86 0 0 1 196 106"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M 24 106 A 86 86 0 0 1 196 106"
                fill="none"
                stroke="url(#tumorGaugeGradient)"
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={arcLength}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
            </svg>

            <div className="gauge-center-text">
              <div className="gauge-label">Tumor Confidence:</div>
              <div className="gauge-value">{tumorConfidence}%</div>
            </div>
          </div>

          <div className={`gauge-risk-label ${riskClassName}`}>{riskCategory}</div>
        </div>

        <div className="wellness-column wellness-column--bordered">
          <h3 className="wellness-title">Wellness Steps</h3>
          <ul className="wellness-list">
            {wellnessSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
