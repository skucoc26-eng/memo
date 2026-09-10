import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { open, save } from "@tauri-apps/plugin-dialog";
import {
  readFile,
  readTextFile,
  remove,
  rename,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import "./App.css";

import { PdfViewer, type Kind, type Tab } from "./components/PdfViewer";
import { HwpViewer } from "./components/HwpViewer";
import { ResizableSplitter } from "./components/ResizableSplitter";
import { MarkdownEditor } from "./components/MarkdownEditor";
import { Sidebar, readDirRecursive, type WorkspaceFile } from "./components/Sidebar";
import { ContextMenu } from "./components/ContextMenu";
import { GlobalSearchModal } from "./components/GlobalSearchModal";
import { TemplateModal } from "./components/TemplateModal";
import { SettingsModal, type AppSettings } from "./components/SettingsModal";
import { ExportModal } from "./components/ExportModal";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export default function MultiTabWorkspace() {
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [library, setLibrary] = useState<Tab[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [paths, setPaths] = useState<Record<string, string>>({});
  const [folder, setFolder] = useState<string | null>(null);
  const [files, setFiles] = useState<WorkspaceFile[]>([]);

  const [dark, setDark] = useState(
    () => localStorage.getItem("coc-note-theme") === "dark",
  );
  const [saveFormat, setSaveFormat] = useState<"md" | "txt" | "json">("md");
  const [splitRatio, setSplitRatio] = useState<number>(50);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    tab: Tab;
  } | null>(null);

  // 저장 완료 토스트 피드백
  const [saveToast, setSaveToast] = useState(false);

  // 설정 및 모달 상태
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem("coc-note-settings");
      return saved
        ? JSON.parse(saved)
        : { syncScroll: false, fontSize: 14, autoSaveMs: 700, defaultFormat: "md" };
    } catch {
      return { syncScroll: false, fontSize: 14, autoSaveMs: 700, defaultFormat: "md" };
    }
  });

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isTemplateOpen, setIsTemplateOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const isSyncingScrollRef = useRef(false);

  const active = tabs.find((tab) => tab.id === activeId);
  const note = active ? notes[active.id] ?? "" : "";

  const update = useCallback(
    (patch: Partial<Tab>) => {
      if (activeId) {
        setTabs((current) =>
          current.map((tab) =>
            tab.id === activeId ? { ...tab, ...patch } : tab,
          ),
        );
      }
    },
    [activeId],
  );

  useEffect(() => {
    localStorage.setItem("coc-note-settings", JSON.stringify(settings));
    setSaveFormat(settings.defaultFormat);
  }, [settings]);

  useEffect(() => {
    localStorage.setItem("coc-note-theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    localStorage.setItem(
      "coc-note-tabs",
      JSON.stringify(tabs.map(({ file: _file, ...tab }) => tab)),
    );
  }, [tabs]);

  useEffect(() => {
    try {
      const rawLibrary = localStorage.getItem("coc-note-library");
      const rawTabs = localStorage.getItem("coc-note-tabs");
      const rawNotes = localStorage.getItem("coc-note-notes");
      const rawPaths = localStorage.getItem("coc-note-paths");

      const parsedTabs = rawTabs ? JSON.parse(rawTabs) : [];
      const parsedLibrary = rawLibrary ? JSON.parse(rawLibrary) : [];
      const parsedNotes = rawNotes ? JSON.parse(rawNotes) : {};
      const parsedPaths = rawPaths ? JSON.parse(rawPaths) : {};

      const validTabs = Array.isArray(parsedTabs) ? parsedTabs : [];
      const validLibrary = Array.isArray(parsedLibrary) ? parsedLibrary : [];
      const validNotes =
        typeof parsedNotes === "object" && parsedNotes !== null
          ? parsedNotes
          : {};
      const validPaths =
        typeof parsedPaths === "object" && parsedPaths !== null
          ? parsedPaths
          : {};

      setTabs(validTabs);
      setActiveId(validTabs[0]?.id ?? null);
      setLibrary(validLibrary.length > 0 ? validLibrary : validTabs);
      setNotes(validNotes);
      setPaths(validPaths);
    } catch (err) {
      console.warn("로컬 스토리지 초기화 실패:", err);
      try {
        const backup = {
          rawTabs: localStorage.getItem("coc-note-tabs"),
          rawLibrary: localStorage.getItem("coc-note-library"),
          rawNotes: localStorage.getItem("coc-note-notes"),
          rawPaths: localStorage.getItem("coc-note-paths"),
        };
        localStorage.setItem(
          `coc-note-corrupted-backup-${Date.now()}`,
          JSON.stringify(backup),
        );
      } catch {
        // 백업 시도 실패 무시
      }
      setTabs([]);
      setLibrary([]);
      setActiveId(null);
      setNotes({});
      setPaths({});
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "coc-note-library",
      JSON.stringify(library.map(({ file: _file, ...tab }) => tab)),
    );
  }, [library]);

  // 앱 내부 저장소 자동 동기화 (autoSaveMs 디바운스 적용)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem("coc-note-notes", JSON.stringify(notes));
      } catch (err) {
        console.error("노트 자동 저장 실패:", err);
      }
    }, settings.autoSaveMs || 700);

    return () => clearTimeout(timer);
  }, [notes, settings.autoSaveMs]);

  useEffect(() => {
    localStorage.setItem("coc-note-paths", JSON.stringify(paths));
  }, [paths]);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, []);

  const addTab = (tab: Tab, content = "") => {
    setTabs((current) =>
      current.some((item) => item.id === tab.id) ? current : [...current, tab],
    );
    setNotes((current) => ({ ...current, [tab.id]: current[tab.id] ?? content }));
    setLibrary((current) =>
      current.some((item) => item.id === tab.id) ? current : [...current, tab],
    );
    setActiveId(tab.id);
  };

  const handleCreateNewTab = useCallback(
    (initialContent?: string | React.MouseEvent) => {
      const newCount =
        tabs.filter((t) => t.name.startsWith("새 노트")).length + 1;
      const newId = `new-note-${Date.now()}`;
      const newTab: Tab = {
        id: newId,
        name: `새 노트 ${newCount}.md`,
        type: "MD",
        page: 1,
        pages: 1,
        scale: 1.35,
        accent: "yellow",
      };
      const content =
        typeof initialContent === "string"
          ? initialContent
          : `# 새 강의 노트 ${newCount}\n\n여기에 노션 스타일로 필기를 작성해 보세요!`;
      addTab(newTab, content);
      return newId;
    },
    [tabs],
  );

  const handleCloseTab = useCallback((id: string) => {
    setTabs((current) => {
      const next = current.filter((tab) => tab.id !== id);
      if (activeId === id) setActiveId(next.at(-1)?.id ?? null);
      return next;
    });
  }, [activeId]);

  const handleInsertPagePin = useCallback((targetPage?: number) => {
    if (!active) return;
    const pageNum = typeof targetPage === "number" ? targetPage : (active.page || 1);
    const pinText = `\n📌 PDF ${pageNum}p 이동`;
    setNotes((current) => ({
      ...current,
      [active.id]: `${current[active.id] ?? ""}${pinText}`,
    }));
  }, [active]);

  // 내부 저장 (팝업 창 없이 앱 내부 데이터베이스에 안전하게 즉시 저장)
  const handleSaveNote = useCallback(() => {
    if (!active) return;
    localStorage.setItem("coc-note-notes", JSON.stringify(notes));
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  }, [active, notes]);

  // 외부 파일 내보내기 1: 마크다운 (.md) 파일로 저장
  const handleExportMd = async () => {
    if (!active) return;
    const exportPath = await save({
      defaultPath: active.name.replace(/\.[^.]+$/, ".md"),
      filters: [{ name: "Markdown File", extensions: ["md"] }],
    });
    if (exportPath) {
      await writeTextFile(exportPath, notes[active.id] ?? "");
      setPaths((current) => ({ ...current, [active.id]: exportPath }));
      alert("마크다운 파일로 내보내기가 완료되었습니다!");
    }
  };

  // 외부 파일 내보내기 2: 텍스트 (.txt) 파일로 저장
  const handleExportTxt = async () => {
    if (!active) return;
    const exportPath = await save({
      defaultPath: active.name.replace(/\.[^.]+$/, ".txt"),
      filters: [{ name: "Text File", extensions: ["txt"] }],
    });
    if (exportPath) {
      await writeTextFile(exportPath, notes[active.id] ?? "");
      alert("텍스트 파일로 내보내기가 완료되었습니다!");
    }
  };

  // 외부 파일 내보내기 3: PDF / 인쇄 문서
  const handleExportPdf = useCallback(() => {
    if (!active) return;
    const currentNote = notes[active.id] ?? "";

    let iframe = document.getElementById("print-iframe") as HTMLIFrameElement;
    if (!iframe) {
      iframe = document.createElement("iframe");
      iframe.id = "print-iframe";
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      document.body.appendChild(iframe);
    }

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const safeTitle = escapeHtml(active.name);
    const safeContent = escapeHtml(currentNote).replace(/\n/g, "<br/>");
    const safeDate = escapeHtml(new Date().toLocaleDateString());

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${safeTitle} - COC Note Export</title>
          <style>
            body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; padding: 40px; color: #111; line-height: 1.8; max-width: 800px; margin: 0 auto; }
            h1 { font-size: 26px; border-bottom: 2px solid #ff6b57; padding-bottom: 8px; color: #111; }
            h2 { font-size: 20px; border-bottom: 1px solid #ddd; margin-top: 24px; padding-bottom: 4px; }
            h3 { font-size: 16px; margin-top: 18px; }
            blockquote { border-left: 4px solid #ff6b57; padding: 10px 16px; background: #fff5f3; color: #555; margin: 16px 0; border-radius: 0 6px 6px 0; }
            pre, code { background: #f3f4f6; padding: 4px 8px; border-radius: 4px; font-family: monospace; font-size: 13px; }
            .meta { font-size: 11px; color: #888; border-bottom: 1px solid #eee; padding-bottom: 12px; margin-bottom: 24px; }
          </style>
        </head>
        <body>
          <div class="meta">COC Note Export • ${safeDate}</div>
          <h2>${safeTitle}</h2>
          <div>${safeContent}</div>
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 150);
  }, [active, notes]);

  // 외부 파일 내보내기 4: JSON (.json) 파일로 저장
  const handleExportJson = async () => {
    if (!active) return;
    const exportPath = await save({
      defaultPath: active.name.replace(/\.[^.]+$/, ".json"),
      filters: [{ name: "JSON Data File", extensions: ["json"] }],
    });
    if (exportPath) {
      const exportData = {
        version: "1.0",
        exportedAt: new Date().toISOString(),
        document: {
          id: active.id,
          name: active.name,
          type: active.type,
          page: active.page,
          pages: active.pages,
        },
        content: notes[active.id] ?? "",
      };
      await writeTextFile(exportPath, JSON.stringify(exportData, null, 2));
      alert("JSON 데이터 파일로 내보내기가 완료되었습니다!");
    }
  };

  // 선택된 포맷(MD/TXT/JSON)으로 즉시 파일 내보내기
  const handleExportByFormat = useCallback(
    async (format: "md" | "txt" | "json" = saveFormat) => {
      if (format === "md") await handleExportMd();
      else if (format === "txt") await handleExportTxt();
      else if (format === "json") await handleExportJson();
    },
    [saveFormat, active, notes],
  );

  const handleDocScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!settings.syncScroll || isSyncingScrollRef.current) return;
    const docEl = e.currentTarget;
    const editorEl = document.querySelector(".single-canvas-container");
    if (!editorEl) return;

    isSyncingScrollRef.current = true;
    const scrollPercentage =
      docEl.scrollTop / (docEl.scrollHeight - docEl.clientHeight || 1);
    editorEl.scrollTop =
      scrollPercentage * (editorEl.scrollHeight - editorEl.clientHeight);

    setTimeout(() => {
      isSyncingScrollRef.current = false;
    }, 50);
  };

  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.ctrlKey || e.metaKey;

      if (isCmdOrCtrl) {
        if (e.key.toLowerCase() === "n") {
          e.preventDefault();
          handleCreateNewTab();
        } else if (e.key.toLowerCase() === "w" && activeId) {
          e.preventDefault();
          handleCloseTab(activeId);
        } else if (
          e.key.toLowerCase() === "k" ||
          (e.shiftKey && e.key.toLowerCase() === "f")
        ) {
          e.preventDefault();
          setIsSearchOpen((v) => !v);
        } else if (e.shiftKey && e.key.toLowerCase() === "p") {
          e.preventDefault();
          handleInsertPagePin();
        } else if (e.shiftKey && e.key.toLowerCase() === "t") {
          e.preventDefault();
          setIsTemplateOpen((v) => !v);
        } else if (e.key.toLowerCase() === "e") {
          e.preventDefault();
          if (e.shiftKey) {
            setIsExportOpen(true);
          } else {
            void handleExportByFormat();
          }
        } else if (e.key.toLowerCase() === "s") {
          e.preventDefault();
          handleSaveNote();
        } else if (e.key.toLowerCase() === "d") {
          e.preventDefault();
          setDark((v) => !v);
        }
      }
    };

    window.addEventListener("keydown", handleGlobalShortcuts);
    return () => window.removeEventListener("keydown", handleGlobalShortcuts);
  }, [
    activeId,
    handleCreateNewTab,
    handleCloseTab,
    handleInsertPagePin,
    handleSaveNote,
    handleExportByFormat,
  ]);

  const handleImportFile = (file?: File) => {
    if (!file) return;
    const ext = file.name.toLowerCase().split(".").pop();
    const type: Kind =
      ext === "hwp" ? "HWP" : ext === "md" || ext === "txt" ? "MD" : "PDF";

    const tab: Tab = {
      id: `${file.name}-${file.lastModified}`,
      name: file.name,
      type,
      file,
      page: 1,
      pages: 1,
      scale: 1.35,
      accent: type === "PDF" ? "coral" : type === "HWP" ? "blue" : "yellow",
    };

    if (type === "MD") {
      const reader = new FileReader();
      reader.onload = () => addTab(tab, String(reader.result ?? ""));
      reader.readAsText(file);
    } else {
      addTab(tab);
    }
  };

  const handleOpenFolder = async () => {
    const selected = await open({
      directory: true,
      multiple: false,
      title: "IDE 워크스페이스 폴더 선택",
    });
    if (!selected || Array.isArray(selected)) return;

    setFolder(selected);
    const scannedFiles = await readDirRecursive(selected);
    setFiles(scannedFiles);
  };

  const handleOpenPath = async (entry: {
    name: string;
    path: string;
    type: Kind;
  }) => {
    try {
      const data = await readFile(entry.path);
      if (entry.type === "MD") {
        const textContent = await readTextFile(entry.path);
        addTab(
          {
            id: entry.path,
            name: entry.name,
            type: "MD",
            path: entry.path,
            page: 1,
            pages: 0,
            scale: 1.35,
            accent: "yellow",
          },
          textContent,
        );
      } else {
        addTab({
          id: entry.path,
          name: entry.name,
          type: entry.type,
          path: entry.path,
          file: new File([data], entry.name),
          page: 1,
          pages: 1,
          scale: 1.35,
          accent: entry.type === "HWP" ? "blue" : "coral",
        });
      }
    } catch (err) {
      console.error("파일 열기 실패:", err);
      alert("파일을 열지 못했습니다.");
    }
  };

  const handleShowContextMenu = (
    event: MouseEvent<HTMLButtonElement>,
    tab: Tab,
  ) => {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY, tab });
  };

  const handleRemoveFromLibrary = (tab: Tab) => {
    setLibrary((current) => current.filter((item) => item.id !== tab.id));
    handleCloseTab(tab.id);
    setContextMenu(null);
  };

  const handleDeleteFile = async (tab: Tab) => {
    if (!tab.path || !window.confirm(`원본 파일을 삭제할까요?\n${tab.name}`))
      return;
    try {
      await remove(tab.path);
      handleRemoveFromLibrary(tab);
    } catch {
      window.alert("파일을 삭제하지 못했습니다.");
    }
  };

  const handleRenameFile = async (tab: Tab) => {
    if (!tab.path) return;
    const nextName = window.prompt("새 파일 이름", tab.name)?.trim();
    if (!nextName || nextName === tab.name) return;

    const dirSeparator = tab.path.includes("/") ? "/" : "\\";
    const lastIdx = tab.path.lastIndexOf(dirSeparator);
    const nextPath = `${tab.path.substring(0, lastIdx + 1)}${nextName}`;

    try {
      await rename(tab.path, nextPath);
      setTabs((current) =>
        current.map((item) =>
          item.id === tab.id
            ? { ...item, name: nextName, path: nextPath }
            : item,
        ),
      );
      setLibrary((current) =>
        current.map((item) =>
          item.id === tab.id
            ? { ...item, name: nextName, path: nextPath }
            : item,
        ),
      );
    } catch {
      window.alert("파일 이름을 바꾸지 못했습니다.");
    }
    setContextMenu(null);
  };

  const handleReopen = async (tab: Tab) => {
    if (!tab.file && tab.path) {
      await handleOpenPath({ name: tab.name, path: tab.path, type: tab.type });
      return;
    }
    setTabs((current) =>
      current.some((item) => item.id === tab.id) ? current : [...current, tab],
    );
    setActiveId(tab.id);
  };

  const handleApplyTemplate = (tmplContent: string) => {
    if (!active) {
      handleCreateNewTab(tmplContent);
      return;
    }
    setNotes((current) => ({
      ...current,
      [active.id]: tmplContent,
    }));
  };

  return (
    <main className={`app-shell ${dark ? "dark-mode" : ""}`}>
      {/* 상단 툴바 */}
      <header className="topbar">
        <div className="brand-lockup">
          <span className="brand-mark">C</span>
          <span className="brand-name">COC Note</span>
          <span className="workspace-label">내 워크스페이스</span>
        </div>
        <div className="topbar-actions">
          <button
            className="icon-button"
            onClick={() => setIsSearchOpen(true)}
            title="전역 통합 검색 (Ctrl+Shift+F)"
          >
            🔍 빠른 검색 (Ctrl+K)
          </button>
          <button
            className="icon-button"
            onClick={() => setIsSettingsOpen(true)}
            title="앱 설정 모달 열기"
          >
            ⚙️ 설정
          </button>
          <button
            className="icon-button"
            onClick={() => setDark((v) => !v)}
            aria-label="다크모드 전환"
            title="다크모드 / 라이트모드 전환 (Ctrl+D)"
          >
            {dark ? "☀️ 라이트" : "🌙 다크"}
          </button>
        </div>
      </header>

      <div className="app-body">
        {/* 사이드바 탐색기 */}
        <Sidebar
          folder={folder}
          files={files}
          library={library}
          activeId={activeId}
          onOpenFolder={handleOpenFolder}
          onOpenPath={handleOpenPath}
          onImportFile={handleImportFile}
          onReopen={handleReopen}
          onShowContextMenu={handleShowContextMenu}
        />

        {/* 중앙 작업 공간 */}
        <section className="workspace">
          {/* 탭 바 */}
          <nav className="tabs" aria-label="열린 문서">
            {tabs.map((tab) => (
              <button
                className={`tab ${activeId === tab.id ? "active" : ""}`}
                key={tab.id}
                onClick={() => setActiveId(tab.id)}
                onContextMenu={(e) => handleShowContextMenu(e, tab)}
                type="button"
              >
                <span className={`file-icon ${tab.accent}`}>{tab.type}</span>
                <span className="tab-name">{tab.name}</span>
                <span
                  className="tab-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseTab(tab.id);
                  }}
                  title="탭 닫기 (Ctrl+W)"
                >
                  ✕
                </span>
              </button>
            ))}
            <button
              className="tab add-tab-btn"
              type="button"
              onClick={() => handleCreateNewTab()}
              title="새 마크다운 노트 추가 (Ctrl+N)"
            >
              ＋ 새 탭
            </button>
          </nav>

          {active && (
            <div className="active-workspace">
              {/* 문서 뷰어 컨트롤 바 */}
              <div className="toolbar">
                <div className="breadcrumbs">
                  <span>문서</span>
                  <b>/</b>
                  <strong>{active.name}</strong>
                </div>
                <div className="tool-actions">
                  <button
                    onClick={() =>
                      update({ scale: Math.max(0.7, active.scale - 0.15) })
                    }
                    type="button"
                    title="축소"
                  >
                    -
                  </button>
                  <span>
                    {active.type === "PDF"
                      ? `${Math.round((active.scale / 1.35) * 100)}% (${active.page}/${active.pages}p)`
                      : active.type}
                  </span>
                  <button
                    onClick={() =>
                      update({ scale: Math.min(2.7, active.scale + 0.15) })
                    }
                    type="button"
                    title="확대"
                  >
                    +
                  </button>
                  {active.type === "PDF" && (
                    <>
                      <button
                        onClick={() =>
                          update({ page: Math.max(1, active.page - 1) })
                        }
                        type="button"
                        title="이전 페이지"
                      >
                        &lt;
                      </button>
                      <button
                        onClick={() =>
                          update({
                            page: Math.min(active.pages, active.page + 1),
                          })
                        }
                        type="button"
                        title="다음 페이지"
                      >
                        &gt;
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* 스플릿 뷰 패널 */}
              <div className="split-view" ref={containerRef}>
                {/* 좌측 문서 패널 */}
                <article
                  className="document-pane"
                  style={{ width: `${splitRatio}%`, flex: `0 0 ${splitRatio}%` }}
                >
                  <div className="document-scroller" onScroll={handleDocScroll}>
                    {active.file && active.type === "PDF" && (
                      <PdfViewer
                        file={active.file}
                        tab={active}
                        update={update}
                        onInsertPinForPage={handleInsertPagePin}
                      />
                    )}
                    {active.file && active.type === "HWP" && (
                      <HwpViewer file={active.file} />
                    )}
                    {!active.file && active.type === "MD" && (
                      <div className="empty-document">
                        <span>MD</span>
                        <h2>{active.name}</h2>
                        <p>오른쪽 마크다운 편집기에서 필기를 작성하세요.</p>
                      </div>
                    )}
                    {!active.file && active.type !== "MD" && (
                      <div className="empty-document">
                        <span>{active.type}</span>
                        <h2>원본 파일을 다시 선택하세요</h2>
                        <p>경로 정보가 없거나 세션이 종료된 파일입니다.</p>
                      </div>
                    )}
                  </div>
                </article>

                {/* 중앙 분할선 (드래그 조절) */}
                <ResizableSplitter
                  splitRatio={splitRatio}
                  onRatioChange={setSplitRatio}
                  containerRef={containerRef}
                />

                {/* 우측 노션 라이브 필기 에디터 패널 */}
                <div style={{ flex: 1, minWidth: 0, display: "flex" }}>
                  <MarkdownEditor
                    note={note}
                    onChangeNote={(newNote) =>
                      setNotes((current) => ({
                        ...current,
                        [active.id]: newNote,
                      }))
                    }
                    onSave={handleSaveNote}
                    saveFormat={saveFormat}
                    onChangeSaveFormat={setSaveFormat}
                    onQuickExport={handleExportByFormat}
                    activeDocName={active.name}
                    activePdfPage={active.type === "PDF" ? active.page : undefined}
                    onInsertPagePin={handleInsertPagePin}
                    onOpenTemplates={() => setIsTemplateOpen(true)}
                    onExportNote={() => setIsExportOpen(true)}
                    onJumpToPage={(pageNum) => update({ page: pageNum })}
                    fontSize={settings.fontSize}
                  />
                </div>
              </div>
            </div>
          )}

          {!active && (
            <div className="empty-workspace">
              <h2>자료를 열거나 새로 추가하세요</h2>
              <p>왼쪽 탐색기에서 파일을 선택하거나 [자료 가져오기], [＋ 새 탭]을 눌러 필기를 시작하세요.</p>
            </div>
          )}
        </section>
      </div>

      {/* 저장 피드백 알림 토스트 */}
      {saveToast && <div className="save-toast">✓ 앱 내부 저장소에 안전하게 저장되었습니다</div>}

      {/* 정돈된 하단 상태바 */}
      <footer className="statusbar">
        <span className="status-item">🔒 로컬 앱 전용 저장소</span>
        <span className="status-item">
          스크롤 모드: {settings.syncScroll ? "📜 동시 스크롤" : "📄 개별 스크롤"} | 폰트: {settings.fontSize}px
        </span>
        <span className="status-item">열린 문서: {tabs.length}개</span>
      </footer>

      {/* 모달 팝업들 */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        tabs={tabs}
        notes={notes}
        onSelectTab={(tabId) => setActiveId(tabId)}
      />

      <TemplateModal
        isOpen={isTemplateOpen}
        onClose={() => setIsTemplateOpen(false)}
        onApplyTemplate={handleApplyTemplate}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        docName={active?.name ?? "노트"}
        onExportMd={handleExportMd}
        onExportPdf={handleExportPdf}
        onExportTxt={handleExportTxt}
        onExportJson={handleExportJson}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
        dark={dark}
        onToggleDark={() => setDark((v) => !v)}
      />

      {/* 우클릭 컨텍스트 메뉴 */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          tab={contextMenu.tab}
          onCloseMenu={() => setContextMenu(null)}
          onReopen={handleReopen}
          onCloseTab={handleCloseTab}
          onSaveNote={handleSaveNote}
          onRenameFile={handleRenameFile}
          onRemoveFromLibrary={handleRemoveFromLibrary}
          onDeleteFile={handleDeleteFile}
        />
      )}
    </main>
  );
}
