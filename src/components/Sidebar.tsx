import { useRef, useState, type MouseEvent } from "react";
import { readDir } from "@tauri-apps/plugin-fs";
import type { Kind, Tab } from "./PdfViewer";

export interface WorkspaceFile {
  name: string;
  path: string;
  type: Kind;
  isDir: boolean;
  children?: WorkspaceFile[];
}

interface SidebarProps {
  folder: string | null;
  files: WorkspaceFile[];
  library: Tab[];
  activeId: string | null;
  onOpenFolder: () => void;
  onOpenPath: (file: { name: string; path: string; type: Kind }) => void;
  onImportFile: (file?: File) => void;
  onReopen: (tab: Tab) => void;
  onShowContextMenu: (e: MouseEvent<HTMLButtonElement>, tab: Tab) => void;
}

export async function readDirRecursive(dirPath: string): Promise<WorkspaceFile[]> {
  try {
    const entries = await readDir(dirPath);
    const result: WorkspaceFile[] = [];

    for (const entry of entries) {
      const sep = dirPath.endsWith("/") || dirPath.endsWith("\\")
        ? ""
        : dirPath.includes("/") && !dirPath.includes("\\")
          ? "/"
          : "\\";
      const fullPath = `${dirPath}${sep}${entry.name}`;

      if (entry.isDirectory) {
        const children = await readDirRecursive(fullPath);
        if (children.length > 0) {
          result.push({
            name: entry.name,
            path: fullPath,
            type: "MD",
            isDir: true,
            children,
          });
        }
      } else {
        const ext = entry.name.toLowerCase().split(".").pop();
        if (ext === "pdf" || ext === "hwp" || ext === "md" || ext === "txt") {
          const type: Kind =
            ext === "hwp" ? "HWP" : ext === "md" || ext === "txt" ? "MD" : "PDF";
          result.push({
            name: entry.name,
            path: fullPath,
            type,
            isDir: false,
          });
        }
      }
    }

    return result;
  } catch (err) {
    console.warn("폴더 스캔 실패:", dirPath, err);
    return [];
  }
}

function FileTreeItem({
  item,
  onOpenPath,
}: {
  item: WorkspaceFile;
  onOpenPath: (file: { name: string; path: string; type: Kind }) => void;
}) {
  const [expanded, setExpanded] = useState(true);

  if (item.isDir) {
    return (
      <div className="directory-group">
        <button
          className="directory-row"
          type="button"
          onClick={() => setExpanded(!expanded)}
        >
          <span className="folder-icon">{expanded ? "📂" : "📁"}</span>
          <span className="file-name">{item.name}</span>
        </button>
        {expanded && item.children && (
          <div className="directory-children">
            {item.children.map((child) => (
              <FileTreeItem
                key={child.path}
                item={child}
                onOpenPath={onOpenPath}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      className="file-row"
      onClick={() => onOpenPath({ name: item.name, path: item.path, type: item.type })}
      type="button"
    >
      <span
        className={`file-icon ${
          item.type === "PDF" ? "coral" : item.type === "HWP" ? "blue" : "yellow"
        }`}
      >
        {item.type}
      </span>
      <span className="file-name">{item.name}</span>
    </button>
  );
}

export function Sidebar({
  folder,
  files,
  library,
  activeId,
  onOpenFolder,
  onOpenPath,
  onImportFile,
  onReopen,
  onShowContextMenu,
}: SidebarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredLibrary = library.filter((tab) =>
    tab.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const notesList = filteredLibrary.filter((t) => t.type === "MD");
  const docsList = filteredLibrary.filter((t) => t.type === "PDF" || t.type === "HWP");

  return (
    <aside className="sidebar">
      <div className="sidebar-heading">
        <div>
          <span className="eyebrow">WORKSPACE</span>
          <h1>내 탐색기</h1>
        </div>
        <button
          className="icon-button small"
          onClick={onOpenFolder}
          aria-label="폴더 선택"
          title="IDE 방식 워크스페이스 폴더 열기"
        >
          📁 폴더 열기
        </button>
      </div>

      {/* 검색 바 */}
      <div className="search-box">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="자료 및 노트 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearchQuery("")}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.hwp,.md,.txt"
        hidden
        onChange={(e) => onImportFile(e.target.files?.[0])}
      />

      <button
        className="drop-zone"
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.[0]) {
            onImportFile(e.dataTransfer.files[0]);
          }
        }}
      >
        <span className="drop-icon">⬆</span>
        <span>
          <strong>자료 가져오기 (PDF/HWP)</strong>
          <small>클릭하거나 파일 드래그앤드롭</small>
        </span>
      </button>

      {/* 1. IDE 워크스페이스 스캔 탐색기 */}
      {files.length > 0 && (
        <div className="tree-section">
          <div className="tree-label">
            <span>📁 {folder?.split(/[\\/]/).pop() || "워크스페이스 폴더"}</span>
            <em>{files.length}</em>
          </div>
          <div className="file-list">
            {files.map((entry) => (
              <FileTreeItem key={entry.path} item={entry} onOpenPath={onOpenPath} />
            ))}
          </div>
        </div>
      )}

      {/* 2. 내 필기 노트 목록 (앱 내부 영구 저장) */}
      <div className="tree-section library-list">
        <div className="tree-label">
          <span>🎓 내 필기 노트</span>
          <em>{notesList.length}</em>
        </div>
        <div className="file-list">
          {notesList.map((tab) => (
            <button
              className={`file-row ${activeId === tab.id ? "active" : ""}`}
              key={tab.id}
              onClick={() => onReopen(tab)}
              onContextMenu={(e) => onShowContextMenu(e, tab)}
              type="button"
            >
              <span className="file-icon yellow">MD</span>
              <span className="file-name">{tab.name}</span>
            </button>
          ))}
          {notesList.length === 0 && (
            <div className="empty-search-hint">작성된 노트가 없습니다.</div>
          )}
        </div>
      </div>

      {/* 3. 보관된 학습 자료 (PDF / HWP) */}
      <div className="tree-section library-list">
        <div className="tree-label">
          <span>📑 학습 자료 (PDF/HWP)</span>
          <em>{docsList.length}</em>
        </div>
        <div className="file-list">
          {docsList.map((tab) => (
            <button
              className={`file-row ${activeId === tab.id ? "active" : ""}`}
              key={tab.id}
              onClick={() => onReopen(tab)}
              onContextMenu={(e) => onShowContextMenu(e, tab)}
              type="button"
            >
              <span className={`file-icon ${tab.accent}`}>{tab.type}</span>
              <span className="file-name">{tab.name}</span>
            </button>
          ))}
          {docsList.length === 0 && (
            <div className="empty-search-hint">보관된 자료가 없습니다.</div>
          )}
        </div>
      </div>

      <div className="sidebar-footer">
        <button type="button" onClick={onOpenFolder}>
          📂 IDE 폴더 탐색기 열기
        </button>
      </div>
    </aside>
  );
}
