import { useRef, useState } from 'react';

export default function ScanUploadCard({
  fileName,
  uploadStatus,
  isAnalyzing,
  errorMessage,
  onFileSelect,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFiles(files) {
    const file = files?.[0];
    if (file && !isAnalyzing && onFileSelect) {
      onFileSelect(file);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    handleFiles(event.dataTransfer.files);
  }

  return (
    <section className="portal-card">
      <h2 className="card-title">Brain CT / MRI Scan Analysis</h2>

      <div
        role="button"
        tabIndex={0}
        className={`upload-dropzone ${isDragging ? 'upload-dropzone--active' : ''} ${
          isAnalyzing ? 'upload-dropzone--busy' : ''
        }`}
        onClick={() => !isAnalyzing && fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (!isAnalyzing && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isAnalyzing) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        aria-label="Upload brain CT or MRI scan"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="upload-icon" aria-hidden="true">
          {isAnalyzing ? (
            <span className="upload-spinner" />
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              width="28"
              height="28"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          )}
        </div>

        <div className="upload-filename-row">
          <span className="upload-filename">{fileName}</span>
          {!isAnalyzing && !errorMessage && (
            <span className="upload-check" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
            </span>
          )}
        </div>

        <p className="upload-status">
          {isAnalyzing ? 'Running brain tumor AI model...' : uploadStatus}
        </p>
        <p className="upload-hint">Click or drop a CT / MRI image to run live inference</p>
      </div>

      {errorMessage && (
        <div className="upload-error" role="alert">
          {errorMessage}
        </div>
      )}
    </section>
  );
}
