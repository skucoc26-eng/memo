import { useEffect, useState } from "react";
import { NotionLiveCanvas } from "./NotionLiveCanvas";

interface MarkdownEditorProps {
  note: string;
  onChangeNote: (newNote: string) => void;
  onSave: () => void;
  saveFormat: "md" | "txt" | "json";
  onChangeSaveFormat: (format: "md" | "txt" | "json") => void;
  onQuickExport?: (format: "md" | "txt" | "json") => void;
  activeDocName: string;
  activePdfPage?: number;
  onInsertPagePin?: () => void;
  onOpenTemplates?: () => void;
  onExportNote?: () => void;
  onJumpToPage?: (pageNum: number) => void;
  fontSize?: number;
}

export function MarkdownEditor({
  note,
  onChangeNote,
  onSave,
  saveFormat,
  onChangeSaveFormat,
  onQuickExport,
  activePdfPage,
  onInsertPagePin,
  onOpenTemplates,
  onExportNote,
  onJumpToPage,
  fontSize,
}: MarkdownEditorProps) {
  const [isRawMode, setIsRawMode] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === "s") {
          e.preventDefault();
          onSave();
        } else if (e.key.toLowerCase() === "e") {
          e.preventDefault();
          if (onQuickExport) {
            onQuickExport(saveFormat);
          } else if (onExportNote) {
            onExportNote();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onSave, onExportNote, onQuickExport, saveFormat]);

  return (
    <section className="editor-pane">
      {/* 노션 에디터 상단 헤더 */}
      <div className="editor-heading">
        <div>
          <span className="eyebrow">NOTION WORKSPACE</span>
          <h2>필기 노트</h2>
        </div>
        <div className="save-controls">
          {onOpenTemplates && (
            <button
              className="action-pill-btn"
              onClick={onOpenTemplates}
              type="button"
              title="대학생 필기 템플릿 불러오기 (Ctrl+Shift+T)"
            >
              🎓 템플릿
            </button>
          )}

          {activePdfPage !== undefined && onInsertPagePin && (
            <button
              className="action-pill-btn pin-btn"
              onClick={onInsertPagePin}
              type="button"
              title={`현재 PDF ${activePdfPage}p 연동 핀 추가 (Ctrl+Shift+P)`}
            >
              📌 {activePdfPage}p 핀 추가
            </button>
          )}

          {onQuickExport ? (
            <div style={{ display: "inline-flex", gap: "2px" }}>
              <button
                className="action-pill-btn export-btn"
                onClick={() => onQuickExport(saveFormat)}
                type="button"
                title={`선택된 .${saveFormat} 파일로 바로 내보내기 (Ctrl+E)`}
              >
                📄 .{saveFormat.toUpperCase()} 내보내기
              </button>
              {onExportNote && (
                <button
                  className="action-pill-btn"
                  onClick={onExportNote}
                  type="button"
                  title="PDF 포함 전체 내보내기 메뉴 열기"
                  style={{ padding: "4px 7px" }}
                >
                  ▾
                </button>
              )}
            </div>
          ) : (
            onExportNote && (
              <button
                className="action-pill-btn export-btn"
                onClick={onExportNote}
                type="button"
                title="외부 파일로 내보내기 (Ctrl+E)"
              >
                📄 내보내기...
              </button>
            )
          )}

          <button
            className="save-button"
            onClick={onSave}
            type="button"
            title="앱 내부 저장소에 바로 저장 (Ctrl+S)"
          >
            💾 저장
          </button>
        </div>
      </div>

      {/* 툴바 & 노션 뷰어 스위처 */}
      <div className="editor-toolbar">
        <div className="mode-toggle-group">
          <button
            className={`mode-btn ${!isRawMode ? "active" : ""}`}
            onClick={() => setIsRawMode(false)}
            type="button"
            title="노션 실시간 라이브 캔버스"
          >
            ✨ 노션 캔버스
          </button>
          <button
            className={`mode-btn ${isRawMode ? "active" : ""}`}
            onClick={() => setIsRawMode(true)}
            type="button"
            title="마크다운 소스 코드 모드"
          >
            💻 마크다운 소스
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <label style={{ fontSize: "12px", opacity: 0.8 }}>저장 포맷:</label>
          <select
            value={saveFormat}
            onChange={(e) => onChangeSaveFormat(e.target.value as "md" | "txt" | "json")}
            style={{
              padding: "3px 8px",
              borderRadius: "4px",
              fontSize: "12px",
              border: "1px solid rgba(128, 128, 128, 0.3)",
              background: "inherit",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            <option value="md">Markdown (.md)</option>
            <option value="txt">Text (.txt)</option>
            <option value="json">JSON (.json)</option>
          </select>
        </div>

        <span className="toolbar-hint">단축키: <b>/</b> 명령어 | <b>Ctrl+N</b> 새노트 | <b>Ctrl+K</b> 검색</span>
      </div>

      {/* 단일 노션 캔버스 에디터 */}
      <div className="single-canvas-container">
        {!isRawMode ? (
          <NotionLiveCanvas
            note={note}
            onChangeNote={onChangeNote}
            onSave={onSave}
            onJumpToPage={onJumpToPage}
            onInsertPdfPin={onInsertPagePin}
            onOpenTemplates={onOpenTemplates}
            onOpenExportModal={onExportNote}
            fontSize={fontSize}
          />
        ) : (
          <textarea
            className="raw-markdown-editor"
            aria-label="마크다운 소스 편집"
            placeholder="# 마크다운 원본 코드를 작성하세요..."
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
          />
        )}
      </div>

      <div className="editor-footer">
        <span>글자 수: {note.length}자</span>
        <span>앱 내부 자동 동기화 중 | Ctrl+S (앱 내부 저장) | Ctrl+E (외부 내보내기)</span>
      </div>
    </section>
  );
}
