import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { open, save } from "@tauri-apps/plugin-dialog";
import {
  readDir,
  readFile,
  readTextFile,
  remove,
  rename,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import { marked } from "marked";
import "./App.css";

type Kind = "PDF" | "HWP" | "MD";
type Tab = {
  id: string;
  name: string;
  type: Kind;
  file?: File;
  path?: string;
  page: number;
  pages: number;
  scale: number;
  accent: string;
};

function PdfView({
  file,
  tab,
  update,
}: {
  file: File;
  tab: Tab;
  update: (patch: Partial<Tab>) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stopped = false;
    void (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() })
        .promise;
      if (stopped || !root.current) return;
      update({ pages: pdf.numPages });
      root.current.replaceChildren();
      for (let number = 1; number <= pdf.numPages; number += 1) {
        const page = await pdf.getPage(number);
        if (stopped || !root.current) return;
        const wrapper = document.createElement("div");
        wrapper.className = "pdf-page";
        wrapper.dataset.page = String(number);
        const canvas = document.createElement("canvas");
        const viewport = page.getViewport({ scale: tab.scale });
        const context = canvas.getContext("2d");
        if (!context) continue;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        wrapper.appendChild(canvas);
        root.current.appendChild(wrapper);
        await page.render({ canvas, canvasContext: context, viewport }).promise;
      }
    })();
    return () => {
      stopped = true;
    };
  }, [file, tab.scale, update]);
  useEffect(() => {
    root.current
      ?.querySelector(`[data-page="${tab.page}"]`)
      ?.scrollIntoView({ behavior: "smooth" });
  }, [tab.page]);
  return <div ref={root} className="pdf-document" aria-label="PDF 문서" />;
}

function HwpView({ file }: { file: File }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let viewer: { distory: () => void } | undefined;
    void file.arrayBuffer().then(async (data) => {
      const { Viewer } = await import("hwp.js");
      if (root.current) viewer = new Viewer(root.current, new Uint8Array(data));
    });
    return () => viewer?.distory();
  }, [file]);
  return <div ref={root} className="hwp-viewer" aria-label="HWP 문서" />;
}

function MultiTabWorkspace() {
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [library, setLibrary] = useState<Tab[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [paths, setPaths] = useState<Record<string, string>>({});
  const [folder, setFolder] = useState<string | null>(null);
  const [files, setFiles] = useState<
    Array<{ name: string; path: string; type: Kind }>
  >([]);
  const [dark, setDark] = useState(
    () => localStorage.getItem("coc-note-theme") === "dark",
  );
  const [preview, setPreview] = useState(false);
  const [saveFormat, setSaveFormat] = useState<'md' | 'txt' | 'json'>('md');
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; tab: Tab } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const active = tabs.find((tab) => tab.id === activeId);
  const note = active ? (notes[active.id] ?? "") : "";
  const update = useCallback(
    (patch: Partial<Tab>) => {
      if (activeId)
        setTabs((current) =>
          current.map((tab) =>
            tab.id === activeId ? { ...tab, ...patch } : tab,
          ),
        );
    },
    [activeId],
  );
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
      const stored = JSON.parse(localStorage.getItem("coc-note-library") ?? "[]") as Tab[];
      const tabsStored = JSON.parse(localStorage.getItem("coc-note-tabs") ?? "[]") as Tab[];
      setTabs(tabsStored);
      setActiveId(tabsStored[0]?.id ?? null);
      setLibrary(stored.length > 0 ? stored : tabsStored);
      setNotes(JSON.parse(localStorage.getItem("coc-note-notes") ?? "{}") as Record<string, string>);
      setPaths(JSON.parse(localStorage.getItem("coc-note-paths") ?? "{}") as Record<string, string>);
    } catch { localStorage.removeItem("coc-note-library"); }
  }, []);
  useEffect(() => {
    localStorage.setItem("coc-note-library", JSON.stringify(library.map(({ file: _file, ...tab }) => tab)));
  }, [library]);
  useEffect(() => { localStorage.setItem("coc-note-notes", JSON.stringify(notes)); }, [notes]);
  useEffect(() => { localStorage.setItem("coc-note-paths", JSON.stringify(paths)); }, [paths]);
  useEffect(() => {
    if (!active || !paths[active.id]) return;
    const timer = window.setTimeout(
      () => void writeTextFile(paths[active.id], note).catch(() => undefined),
      700,
    );
    return () => window.clearTimeout(timer);
  }, [active, note, paths]);
  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const add = (tab: Tab, content = "") => {
    setTabs((current) =>
      current.some((item) => item.id === tab.id) ? current : [...current, tab],
    );
    setNotes((current) => ({ ...current, [tab.id]: current[tab.id] ?? content }));
    setLibrary((current) => current.some((item) => item.id === tab.id) ? current : [...current, tab]);
    setActiveId(tab.id);
  };
  const importFile = (file?: File) => {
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
      reader.onload = () => add(tab, String(reader.result ?? ""));
      reader.readAsText(file);
    } else add(tab);
  };
  const openFolder = async () => {
    const selected = await open({
      directory: true,
      multiple: false,
      title: "워크스페이스 폴더 선택",
    });
    if (!selected || Array.isArray(selected)) return;
    const entries = await readDir(selected);
    setFolder(selected);
    setFiles(
      entries
        .filter((entry) => !entry.isDirectory && !!entry.name)
        .map((entry) => {
          const name = entry.name!;
          const ext = name.toLowerCase().split(".").pop();
          return {
            name,
            path: `${selected}/${name}`,
            type:
              ext === "hwp"
                ? ("HWP" as Kind)
                : ext === "md" || ext === "txt"
                  ? ("MD" as Kind)
                  : ("PDF" as Kind),
          };
        })
        .filter((entry) => ["PDF", "HWP", "MD"].includes(entry.type)),
    );
  };
  const openPath = async (entry: {
    name: string;
    path: string;
    type: Kind;
  }) => {
    const data = await readFile(entry.path);
    if (entry.type === "MD")
      add(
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
        await readTextFile(entry.path),
      );
    else
      add({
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
  };
  const close = (id: string) => {
    setTabs((current) => {
      const next = current.filter((tab) => tab.id !== id);
      if (activeId === id) setActiveId(next.at(-1)?.id ?? null);
      return next;
    });
  };
  const showContextMenu = (event: MouseEvent<HTMLButtonElement>, tab: Tab) => {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY, tab });
  };
  const removeFromLibrary = (tab: Tab) => {
    setLibrary((current) => current.filter((item) => item.id !== tab.id));
    close(tab.id);
    setContextMenu(null);
  };
  const deleteFile = async (tab: Tab) => {
    if (!tab.path || !window.confirm(`원본 파일을 삭제할까요?\n${tab.name}`)) return;
    try {
      await remove(tab.path);
      removeFromLibrary(tab);
    } catch { window.alert('파일을 삭제하지 못했습니다.') }
  };
  const renameFile = async (tab: Tab) => {
    if (!tab.path) return;
    const nextName = window.prompt('새 파일 이름', tab.name)?.trim();
    if (!nextName || nextName === tab.name) return;
    const nextPath = `${tab.path.slice(0, tab.path.lastIndexOf('\\') + 1)}${nextName}`;
    try {
      await rename(tab.path, nextPath);
      setTabs((current) => current.map((item) => item.id === tab.id ? { ...item, name: nextName, path: nextPath } : item));
      setLibrary((current) => current.map((item) => item.id === tab.id ? { ...item, name: nextName, path: nextPath } : item));
    } catch { window.alert('파일 이름을 바꾸지 못했습니다.') }
    setContextMenu(null);
  };
  const reopen = async (tab: Tab) => {
    if (!tab.file && tab.path) {
      await openPath({ name: tab.name, path: tab.path, type: tab.type });
      return;
    }
    setTabs((current) => current.some((item) => item.id === tab.id) ? current : [...current, tab]);
    setActiveId(tab.id);
  };
  const saveNote = async () => {
    if (!active) return;
    const format = saveFormat;
    const path =
      paths[active.id] ??
      (await save({
        defaultPath: active.name.replace(/\.[^.]+$/, `.${format}`),
        filters: [{ name: format.toUpperCase(), extensions: [format] }],
      }));
    if (path) {
      await writeTextFile(
        path,
        format === "json"
          ? JSON.stringify({ document: active.name, content: note }, null, 2)
          : note,
      );
      setPaths((current) => ({ ...current, [active.id]: path }));
    }
  };
  const insertBlock = (prefix: string) => {
    if (!active) return;
    setNotes((current) => ({ ...current, [active.id]: `${note}${note ? '\n\n' : ''}${prefix}` }));
  };

  return (
    <main className={`app-shell ${dark ? "dark-mode" : ""}`}>
      <header className="topbar">
        <div className="brand-lockup">
          <span className="brand-mark">C</span>
          <span className="brand-name">COC Note</span>
          <span className="workspace-label">내 워크스페이스</span>
        </div>
        <div className="topbar-actions">
          <button
            className="icon-button"
            onClick={() => setDark((value) => !value)}
            aria-label="다크모드 전환"
          >
            {dark ? "라이트" : "다크"}
          </button>
        </div>
      </header>
      <div className="app-body">
        <aside className="sidebar">
          <div className="sidebar-heading">
            <div>
              <span className="eyebrow">WORKSPACE</span>
              <h1>내 강의 노트</h1>
            </div>
            <button
              className="icon-button small"
              onClick={() => void openFolder()}
              aria-label="폴더 선택"
            >
              +
            </button>
          </div>
          <input
            ref={input}
            type="file"
            accept=".pdf,.hwp,.md,.txt"
            hidden
            onChange={(event) => importFile(event.target.files?.[0])}
          />
          <button
            className="drop-zone"
            type="button"
            onClick={() => input.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              importFile(event.dataTransfer.files[0]);
            }}
          >
            <span className="drop-icon">^</span>
            <span>
              <strong>자료 가져오기</strong>
              <small>PDF, HWP, Markdown, TXT</small>
            </span>
          </button>
          {files.length > 0 && (
            <div className="tree-section">
              <div className="tree-label">
                {folder?.split(/[\\/]/).pop()} <em>{files.length}</em>
              </div>
              <div className="file-list">
                {files.map((entry) => (
                  <button
                    className="file-row"
                    key={entry.path}
                    onClick={() => void openPath(entry)}
                    type="button"
                  >
                    <span
                      className={`file-icon ${entry.type === "PDF" ? "coral" : entry.type === "HWP" ? "blue" : "yellow"}`}
                    >
                      {entry.type}
                    </span>
                    <span className="file-name">{entry.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="tree-section library-list">
            <div className="tree-label">
              추가한 자료 <em>{library.length}</em>
            </div>
            <div className="file-list">
              {library.map((tab) => (
                <button
                  className={`file-row ${activeId === tab.id ? "active" : ""}`}
                  key={tab.id}
                  onClick={() => void reopen(tab)}
                  onContextMenu={(event) => showContextMenu(event, tab)}
                  type="button"
                >
                  <span className={`file-icon ${tab.accent}`}>{tab.type}</span>
                  <span className="file-name">{tab.name}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="sidebar-footer">
            <button type="button" onClick={() => void openFolder()}>
              워크스페이스 폴더 선택
            </button>
          </div>
        </aside>
        <section className="workspace">
          <nav className="tabs" aria-label="열린 문서">
            {tabs.map((tab) => (
              <button
                className={`tab ${activeId === tab.id ? "active" : ""}`}
                key={tab.id}
                onClick={() => setActiveId(tab.id)}
                onContextMenu={(event) => showContextMenu(event, tab)}
                type="button"
              >
                <span className={`file-icon ${tab.accent}`}>{tab.type}</span>
                {tab.name}
                <span
                  className="tab-close"
                  onClick={(event) => {
                    event.stopPropagation();
                    close(tab.id);
                  }}
                >
                  x
                </span>
              </button>
            ))}
            <button
              className="tab muted"
              type="button"
              onClick={() => input.current?.click()}
            >
              ＋ 새 탭
            </button>
          </nav>
          {active && (
            <div className="active-workspace">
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
                  >
                    -
                  </button>
                  <span>
                    {active.type === "PDF"
                      ? `${Math.round((active.scale / 1.35) * 100)}% ${active.page}/${active.pages}`
                      : active.type}
                  </span>
                  <button
                    onClick={() =>
                      update({ scale: Math.min(2.7, active.scale + 0.15) })
                    }
                    type="button"
                  >
                    +
                  </button>
                  <button
                    onClick={() =>
                      update({ page: Math.max(1, active.page - 1) })
                    }
                    type="button"
                  >
                    &lt;
                  </button>
                  <button
                    onClick={() =>
                      update({ page: Math.min(active.pages, active.page + 1) })
                    }
                    type="button"
                  >
                    &gt;
                  </button>
                </div>
              </div>
              <div className="split-view">
                <article className="document-pane">
                  <div className="document-scroller">
                    {active.file && active.type === "PDF" && (
                      <PdfView
                        file={active.file}
                        tab={active}
                        update={update}
                      />
                    )}
                    {active.file && active.type === "HWP" && (
                      <HwpView file={active.file} />
                    )}
                    {!active.file && active.type === "MD" && (
                      <div className="empty-document">
                        <span>MD</span>
                        <h2>{active.name}</h2>
                        <p>오른쪽 편집기에서 필기를 작성하세요.</p>
                      </div>
                    )}
                    {!active.file && active.type !== "MD" && (
                      <div className="empty-document">
                        <span>{active.type}</span>
                        <h2>원본 파일을 다시 선택하세요</h2>
                        <p>저장된 경로가 없는 임시 파일입니다.</p>
                        <button className="drop-zone" type="button" onClick={() => input.current?.click()}>파일 선택</button>
                      </div>
                    )}
                  </div>
                </article>
                <div className="splitter" />
                <section className="editor-pane">
                  <div className="editor-heading">
                    <div>
                      <span className="eyebrow">QUICK NOTES</span>
                      <h2>필기</h2>
                    </div>
                    <div className="save-controls">
                      <select value={saveFormat} onChange={(event) => setSaveFormat(event.target.value as 'md' | 'txt' | 'json')} aria-label="저장 형식">
                        <option value="md">Markdown (.md)</option>
                        <option value="txt">텍스트 (.txt)</option>
                        <option value="json">JSON (.json)</option>
                      </select>
                      <button className="more-button" onClick={() => void saveNote()} type="button">저장</button>
                    </div>
                  </div>
                  <div className="editor-toolbar">
                    <button
                      className={!preview ? "format-active" : ""}
                      onClick={() => setPreview(false)}
                      type="button"
                    >
                      M
                    </button>
                    <button
                      onClick={() =>
                        setNotes((current) => ({
                          ...current,
                          [active.id]: `${note}**텍스트**`,
                        }))
                      }
                      type="button"
                    >
                      B
                    </button>
                    <button onClick={() => insertBlock('# 제목')} type="button">H1</button>
                    <button onClick={() => insertBlock('- 목록')} type="button">목록</button>
                    <button onClick={() => insertBlock('- [ ] 할 일')} type="button">체크</button>
                    <button
                      onClick={() => setPreview(true)}
                      className={preview ? "format-active" : ""}
                      type="button"
                    >
                      미리보기
                    </button>
                  </div>
                  {preview ? (
                    <div
                      className="markdown-preview"
                      dangerouslySetInnerHTML={{
                        __html: marked.parse(note) as string,
                      }}
                    />
                  ) : (
                    <textarea
                      className="notion-editor"
                      aria-label="필기 입력"
                      placeholder="아이디어를 입력하세요..."
                      value={note}
                      onChange={(event) =>
                        setNotes((current) => ({
                          ...current,
                          [active.id]: event.target.value,
                        }))
                      }
                    />
                  )}
                </section>
              </div>
            </div>
          )}
          {!active && (
            <div className="empty-workspace">
              <h2>자료를 추가하세요</h2>
              <p>왼쪽 자료 가져오기 또는 새 탭으로 문서를 열 수 있습니다.</p>
              <button
                className="drop-zone"
                type="button"
                onClick={() => input.current?.click()}
              >
                자료 가져오기
              </button>
            </div>
          )}
        </section>
      </div>
      <footer className="statusbar">
        <span>로컬 전용</span>
        <span>문서 {tabs.length}개</span>
      </footer>
      {contextMenu && (
        <div className="context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} onClick={(event) => event.stopPropagation()}>
          <button type="button" onClick={() => { void reopen(contextMenu.tab); setContextMenu(null) }}>열기</button>
          <button type="button" onClick={() => { close(contextMenu.tab.id); setContextMenu(null) }}>탭 닫기</button>
          <button type="button" onClick={() => { void saveNote(); setContextMenu(null) }}>메모 저장</button>
          {contextMenu.tab.path && <button type="button" onClick={() => void renameFile(contextMenu.tab)}>이름 바꾸기</button>}
          <span className="context-divider" />
          <button type="button" onClick={() => removeFromLibrary(contextMenu.tab)}>목록에서 제거</button>
          {contextMenu.tab.path && <button className="danger" type="button" onClick={() => void deleteFile(contextMenu.tab)}>원본 파일 삭제</button>}
        </div>
      )}
    </main>
  );
}

export default MultiTabWorkspace;
