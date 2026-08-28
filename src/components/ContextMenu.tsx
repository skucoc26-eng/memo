import type { Tab } from "./PdfViewer";

interface ContextMenuProps {
  x: number;
  y: number;
  tab: Tab;
  onCloseMenu: () => void;
  onReopen: (tab: Tab) => void;
  onCloseTab: (id: string) => void;
  onSaveNote: () => void;
  onRenameFile: (tab: Tab) => void;
  onRemoveFromLibrary: (tab: Tab) => void;
  onDeleteFile: (tab: Tab) => void;
}

export function ContextMenu({
  x,
  y,
  tab,
  onCloseMenu,
  onReopen,
  onCloseTab,
  onSaveNote,
  onRenameFile,
  onRemoveFromLibrary,
  onDeleteFile,
}: ContextMenuProps) {
  const adjustedX = Math.min(x, window.innerWidth - 220);
  const adjustedY = Math.min(y, window.innerHeight - 260);

  return (
    <div
      className="context-menu"
      style={{ left: `${adjustedX}px`, top: `${adjustedY}px` }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => {
          onReopen(tab);
          onCloseMenu();
        }}
      >
        📂 열기
      </button>
      <button
        type="button"
        onClick={() => {
          onCloseTab(tab.id);
          onCloseMenu();
        }}
      >
        ❌ 탭 닫기
      </button>
      <button
        type="button"
        onClick={() => {
          onSaveNote();
          onCloseMenu();
        }}
      >
        💾 메모 저장
      </button>
      {tab.path && (
        <button
          type="button"
          onClick={() => {
            onRenameFile(tab);
            onCloseMenu();
          }}
        >
          ✏️ 이름 바꾸기
        </button>
      )}
      <span className="context-divider" />
      <button
        type="button"
        onClick={() => {
          onRemoveFromLibrary(tab);
          onCloseMenu();
        }}
      >
        🗑️ 목록에서 제거
      </button>
      {tab.path && (
        <button
          className="danger"
          type="button"
          onClick={() => {
            onDeleteFile(tab);
            onCloseMenu();
          }}
        >
          ⚠️ 원본 파일 삭제
        </button>
      )}
    </div>
  );
}
