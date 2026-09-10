import { useEffect, useRef, useState } from "react";

export type Kind = "PDF" | "HWP" | "MD";
export type Tab = {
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

interface PdfViewerProps {
  file: File;
  tab: Tab;
  update: (patch: Partial<Tab>) => void;
  onInsertPinForPage?: (pageNum: number) => void;
}

export function PdfViewer({ file, tab, update, onInsertPinForPage }: PdfViewerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const renderObserverRef = useRef<IntersectionObserver | null>(null);
  const visibilityObserverRef = useRef<IntersectionObserver | null>(null);
  const isScrollingToPageRef = useRef(false);

  const [pdfContextMenu, setPdfContextMenu] = useState<{
    x: number;
    y: number;
    pageNum: number;
  } | null>(null);

  useEffect(() => {
    let stopped = false;
    const renderingMap = new Map<number, boolean>();
    const renderedMap = new Map<number, boolean>();
    const renderTaskMap = new Map<number, any>();

    const pageDimensionMap = new Map<number, { width: number; height: number }>();

    void (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();

        const data = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data }).promise;

        if (stopped || !rootRef.current) return;
        update({ pages: pdf.numPages });

        if (renderObserverRef.current) renderObserverRef.current.disconnect();
        if (visibilityObserverRef.current) visibilityObserverRef.current.disconnect();

        rootRef.current.replaceChildren();

        // 1페이지 기준으로 기본 뷰포트 크기 산출
        const firstPage = await pdf.getPage(1);
        const firstViewport = firstPage.getViewport({ scale: tab.scale });
        const defaultWidth = firstViewport.width;
        const defaultHeight = firstViewport.height;
        pageDimensionMap.set(1, { width: defaultWidth, height: defaultHeight });

        // 모든 페이지의 경량 플레이스홀더 래퍼를 즉시 생성 (스크롤바 및 offsetTop 즉시 확보)
        const wrappers: HTMLElement[] = [];
        for (let number = 1; number <= pdf.numPages; number += 1) {
          const wrapper = document.createElement("div");
          wrapper.className = "pdf-page";
          wrapper.dataset.page = String(number);
          wrapper.style.width = `${defaultWidth}px`;
          wrapper.style.minHeight = `${defaultHeight}px`;
          wrapper.style.margin = "0 auto 24px auto";
          wrapper.style.boxShadow = "0 4px 16px rgba(0, 0, 0, 0.1)";
          wrapper.style.background = "#ffffff";
          wrapper.style.borderRadius = "4px";
          wrapper.style.display = "flex";
          wrapper.style.justifyContent = "center";
          wrapper.style.alignItems = "center";
          wrapper.style.position = "relative";
          wrapper.style.overflow = "hidden";

          const placeholder = document.createElement("div");
          placeholder.className = "pdf-page-placeholder";
          placeholder.style.color = "#888888";
          placeholder.style.fontSize = "13px";
          placeholder.textContent = `페이지 ${number} 불러오는 중...`;
          wrapper.appendChild(placeholder);

          rootRef.current.appendChild(wrapper);
          wrappers.push(wrapper);
        }

        const renderPage = async (pageNum: number, wrapper: HTMLElement) => {
          if (renderingMap.get(pageNum) || renderedMap.get(pageNum) || stopped) return;
          renderingMap.set(pageNum, true);

          try {
            const page = await pdf.getPage(pageNum);
            if (stopped) return;

            const viewport = page.getViewport({ scale: tab.scale });
            pageDimensionMap.set(pageNum, { width: viewport.width, height: viewport.height });

            // 개별 페이지의 실제 규격으로 wrapper 크기 자동 보정
            wrapper.style.width = `${viewport.width}px`;
            wrapper.style.minHeight = `${viewport.height}px`;

            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");
            if (!context) return;

            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.style.display = "block";
            canvas.style.width = "100%";
            canvas.style.height = "auto";

            const renderTask = page.render({ canvas, canvasContext: context, viewport });
            renderTaskMap.set(pageNum, renderTask);
            await renderTask.promise;

            if (stopped) return;
            wrapper.replaceChildren(canvas);
            renderedMap.set(pageNum, true);
          } catch (e: any) {
            if (e?.name !== "RenderingCancelledException") {
              console.warn(`PDF 페이지 ${pageNum} 렌더링 오류:`, e);
            }
          } finally {
            renderingMap.delete(pageNum);
            renderTaskMap.delete(pageNum);
          }
        };

        const cleanupPage = (pageNum: number, wrapper: HTMLElement) => {
          if (renderTaskMap.has(pageNum)) {
            try {
              renderTaskMap.get(pageNum).cancel();
            } catch {}
            renderTaskMap.delete(pageNum);
            renderingMap.delete(pageNum);
          }

          if (renderedMap.get(pageNum)) {
            renderedMap.delete(pageNum);
            wrapper.replaceChildren();

            // 실제 측정된 페이지 크기 유지 (스크롤 점프 방지)
            const dim = pageDimensionMap.get(pageNum);
            if (dim) {
              wrapper.style.width = `${dim.width}px`;
              wrapper.style.minHeight = `${dim.height}px`;
            }

            const placeholder = document.createElement("div");
            placeholder.className = "pdf-page-placeholder";
            placeholder.style.color = "#888888";
            placeholder.style.fontSize = "13px";
            placeholder.textContent = `페이지 ${pageNum}`;
            wrapper.appendChild(placeholder);
          }
        };

        const scroller = rootRef.current.closest(".document-scroller");

        // 1. 뷰포트 인접(Lazy) 렌더링 옵저버 (위아래 800px 여유 범위)
        renderObserverRef.current = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              const pageNum = Number((entry.target as HTMLElement).dataset.page);
              if (isNaN(pageNum)) return;

              if (entry.isIntersecting) {
                void renderPage(pageNum, entry.target as HTMLElement);
              } else {
                cleanupPage(pageNum, entry.target as HTMLElement);
              }
            });
          },
          {
            root: scroller,
            rootMargin: "800px 0px 800px 0px",
            threshold: 0,
          },
        );

        // 2. 현재 활성 페이지 감지 옵저버
        const visibleMap = new Map<number, number>();
        visibilityObserverRef.current = new IntersectionObserver(
          (entries) => {
            if (isScrollingToPageRef.current) return;
            entries.forEach((entry) => {
              const pageNum = Number((entry.target as HTMLElement).dataset.page);
              if (!isNaN(pageNum)) {
                visibleMap.set(pageNum, entry.intersectionRatio);
              }
            });

            let maxRatio = 0;
            let visiblePage = tab.page;
            visibleMap.forEach((ratio, pageNum) => {
              if (ratio > maxRatio) {
                maxRatio = ratio;
                visiblePage = pageNum;
              }
            });

            if (visiblePage && visiblePage !== tab.page && maxRatio > 0.1) {
              update({ page: visiblePage });
            }
          },
          {
            root: scroller,
            threshold: [0.1, 0.3, 0.5, 0.8],
          },
        );

        wrappers.forEach((w) => {
          renderObserverRef.current?.observe(w);
          visibilityObserverRef.current?.observe(w);
        });
      } catch (err) {
        console.error("PDF 렌더링 오류:", err);
      }
    })();

    return () => {
      stopped = true;
      if (renderObserverRef.current) renderObserverRef.current.disconnect();
      if (visibilityObserverRef.current) visibilityObserverRef.current.disconnect();
      renderTaskMap.forEach((task) => {
        try {
          task.cancel();
        } catch {}
      });
      renderTaskMap.clear();
      renderingMap.clear();
      renderedMap.clear();
    };
  }, [file, tab.scale, update]);

  // 📌 핀 클릭 또는 툴바 < > 버튼 클릭 시 해당 PDF 페이지로 정확하고 부드럽게 스크롤
  useEffect(() => {
    if (!rootRef.current) return;
    const scrollerEl = rootRef.current.closest(".document-scroller") as HTMLElement | null;
    const targetPageEl = rootRef.current.querySelector(
      `[data-page="${tab.page}"]`,
    ) as HTMLElement | null;

    if (scrollerEl && targetPageEl) {
      isScrollingToPageRef.current = true;
      const targetTop = targetPageEl.offsetTop - rootRef.current.offsetTop;
      scrollerEl.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });

      const timer = setTimeout(() => {
        isScrollingToPageRef.current = false;
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [tab.page]);

  // 우클릭 마우스 팝업 메뉴
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    const pageEl = (e.target as HTMLElement).closest("[data-page]") as HTMLElement | null;
    const pageNum = pageEl ? Number(pageEl.dataset.page) : tab.page;
    const adjustedX = Math.min(e.clientX, window.innerWidth - 240);
    const adjustedY = Math.min(e.clientY, window.innerHeight - 150);
    setPdfContextMenu({
      x: adjustedX,
      y: adjustedY,
      pageNum: pageNum || 1,
    });
  };

  useEffect(() => {
    const handleGlobalClick = () => setPdfContextMenu(null);
    window.addEventListener("click", handleGlobalClick);
    return () => window.removeEventListener("click", handleGlobalClick);
  }, []);

  return (
    <div
      ref={rootRef}
      className="pdf-document"
      aria-label="PDF 문서"
      onContextMenu={handleContextMenu}
    >
      {pdfContextMenu && (
        <div
          className="context-menu"
          style={{ left: `${pdfContextMenu.x}px`, top: `${pdfContextMenu.y}px` }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              if (onInsertPinForPage) {
                onInsertPinForPage(pdfContextMenu.pageNum);
              } else {
                update({ page: pdfContextMenu.pageNum });
              }
              setPdfContextMenu(null);
            }}
          >
            📌 {pdfContextMenu.pageNum}페이지 연동 핀 노트에 추가
          </button>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(
                `📌 PDF ${pdfContextMenu.pageNum}페이지`,
              );
              setPdfContextMenu(null);
            }}
          >
            📋 {pdfContextMenu.pageNum}페이지 텍스트 복사
          </button>
        </div>
      )}
    </div>
  );
}
