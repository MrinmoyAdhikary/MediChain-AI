import sampleBrainCt from '../../assets/sample-brain-ct.png';

export default function RadiologistViewportCard({
  scan,
  analysis,
  isAnalyzing,
  showInteractiveOverlay,
  onToggleOverlay,
}) {
  const hasLiveInference = Boolean(scan?.originalImageUrl && scan?.heatmapImageUrl);
  const hasUploadedPreview = Boolean(scan?.previewUrl);
  const rois = analysis?.rois || [];
  const isHealthy = analysis?.prediction === 'Healthy';

  const originalSrc = scan?.originalImageUrl || scan?.previewUrl || sampleBrainCt;
  const heatmapSrc = scan?.heatmapImageUrl || originalSrc;

  return (
    <section className="portal-card viewport-card">
      <div className="viewport-header">
        <h2 className="card-title">Radiologist &amp; AI Viewport</h2>

        <label className="viewport-toggle-label">
          <span>Original Image / Interactive Scan</span>
          <button
            type="button"
            role="switch"
            aria-checked={isAnalyzing ? false : showInteractiveOverlay}
            aria-label="Toggle between Original Image and Interactive Scan"
            disabled={isAnalyzing}
            className={`toggle-switch ${
              !isAnalyzing && showInteractiveOverlay ? 'toggle-switch--on' : ''
            } ${isAnalyzing ? 'toggle-switch--disabled' : ''}`}
            onClick={onToggleOverlay}
          >
            <span className="toggle-thumb" />
          </button>
        </label>
      </div>

      <div className="viewport-screen">
        {isAnalyzing || (hasUploadedPreview && !hasLiveInference) ? (
          /* Stage 1: During upload/detection show ONLY the clean original scan (no gradient, no ROI boxes) */
          <div className="scan-pane scan-pane--single">
            <div className="scan-aspect-frame">
              <img
                src={originalSrc}
                alt="Uploaded original brain scan awaiting AI results"
                className="scan-img-fit"
              />
            </div>

            {isAnalyzing && (
              <div className="viewport-status-pill" aria-live="polite">
                <span className="upload-spinner upload-spinner--inline" />
                <span>Original Scan — Detecting pathology...</span>
              </div>
            )}
          </div>
        ) : hasLiveInference ? (
          /* Stage 2: Detection complete — show Grad-CAM & localized ROI together */
          <>
            <div className="scan-pane">
              <div className="scan-aspect-frame">
                <img
                  src={showInteractiveOverlay ? heatmapSrc : originalSrc}
                  alt={
                    showInteractiveOverlay
                      ? 'Grad-CAM heatmap overlay on brain scan'
                      : 'Original uploaded brain scan'
                  }
                  className="scan-img-fit"
                />
              </div>
              <span className="pane-caption">
                {showInteractiveOverlay ? 'Grad-CAM Focus' : 'Original Scan'}
              </span>
            </div>

            <div className="scan-pane">
              <div className="scan-aspect-frame">
                <img
                  src={originalSrc}
                  alt="Brain scan with localized detection bounding box"
                  className="scan-img-fit"
                />

                {showInteractiveOverlay &&
                  rois.map((roi) => {
                    if (!roi.bbox) return null;
                    return (
                      <div
                        key={roi.id}
                        className="roi-dynamic-box"
                        style={{
                          left: `${roi.bbox.xPct}%`,
                          top: `${roi.bbox.yPct}%`,
                          width: `${roi.bbox.wPct}%`,
                          height: `${roi.bbox.hPct}%`,
                        }}
                      >
                        <span className="roi-badge">
                          {roi.id === 1 ? 'Detection Area' : `ROI #${roi.id}`}
                        </span>
                        <span className="roi-centroid" />
                      </div>
                    );
                  })}
              </div>

              {showInteractiveOverlay && isHealthy ? (
                <span className="pane-caption pane-caption--healthy">Healthy Scan</span>
              ) : (
                <span className="pane-caption">
                  {showInteractiveOverlay ? 'Localized Detection' : 'Original Scan'}
                </span>
              )}
            </div>
          </>
        ) : (
          /* Initial default sample screen before user uploads a scan */
          <>
            <div className="scan-pane scan-pane--zoom">
              <img
                src={originalSrc}
                alt="Zoomed brain CT scan slice"
                className="scan-img scan-img--zoom"
              />

              {showInteractiveOverlay && (
                <div className="roi-overlay roi-overlay--left" aria-hidden="true">
                  <div className="roi-heatmap" />
                  <div className="roi-box">
                    <span className="roi-centroid" />
                  </div>
                </div>
              )}
            </div>

            <div className="scan-pane scan-pane--full">
              <img
                src={originalSrc}
                alt="Axial brain CT scan with AI detection overlay"
                className="scan-img scan-img--full"
              />

              {showInteractiveOverlay && (
                <div className="roi-overlay roi-overlay--right">
                  <span className="roi-badge">Detection Area</span>
                  <div className="roi-heatmap" />
                  <div className="roi-box">
                    <span className="roi-centroid" />
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
