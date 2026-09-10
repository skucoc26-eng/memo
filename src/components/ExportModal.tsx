import { useEffect } from "react";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  docName: string;
  onExportMd: () => void;
  onExportPdf: () => void;
  onExportTxt: () => void;
  onExportJson?: () => void;
}

export function ExportModal({
  isOpen,
  onClose,
  docName,
  onExportMd,
  onExportPdf,
  onExportTxt,
  onExportJson,
}: ExportModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content export-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">EXPORT FILE</span>
            <h2>노트 외부 내보내기</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="export-body">
          <p className="export-subtitle">
            '<b>{docName}</b>' 노트를 외부 파일로 내보냅니다.
          </p>

          <div className="export-options-grid">
            <div
              className="export-card"
              onClick={() => {
                onExportMd();
                onClose();
              }}
            >
              <span className="export-icon">📝</span>
              <div className="export-info">
                <h3>마크다운 파일 (.md)</h3>
                <p>로컬 폴더에 마크다운 소스 코드 파일로 저장합니다.</p>
              </div>
              <span className="export-action-label">내보내기 ➔</span>
            </div>

            <div
              className="export-card"
              onClick={() => {
                onExportPdf();
                onClose();
              }}
            >
              <span className="export-icon">📄</span>
              <div className="export-info">
                <h3>PDF / 인쇄 문서 (.pdf)</h3>
                <p>예쁜 서식이 적용된 PDF 파일로 인쇄 및 저장합니다.</p>
              </div>
              <span className="export-action-label">인쇄/저장 ➔</span>
            </div>

            <div
              className="export-card"
              onClick={() => {
                onExportTxt();
                onClose();
              }}
            >
              <span className="export-icon">📑</span>
              <div className="export-info">
                <h3>일반 텍스트 (.txt)</h3>
                <p>어디서나 열어볼 수 있는 순수 텍스트 파일로 저장합니다.</p>
              </div>
              <span className="export-action-label">내보내기 ➔</span>
            </div>

            {onExportJson && (
              <div
                className="export-card"
                onClick={() => {
                  onExportJson();
                  onClose();
                }}
              >
                <span className="export-icon">💾</span>
                <div className="export-info">
                  <h3>JSON 데이터 (.json)</h3>
                  <p>문서 메타데이터와 노트 구조가 포함된 JSON 파일로 저장합니다.</p>
                </div>
                <span className="export-action-label">내보내기 ➔</span>
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <span>* 평소 필기 내용은 앱 내부 데이터베이스에 자동 저장됩니다.</span>
        </div>
      </div>
    </div>
  );
}
