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
  const observerRef = useRef<IntersectionObserver | null>(null);
  const isScrollingToPageRef = useRef(false);

  const [pdfContextMenu, setPdfContextMenu] = useState<{
    x: number;
    y: number;
    pageNum: number;
  } | null>(null);

  useEffect(() => {
    let stopped = false;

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

        if (observerRef.current) {
          observerRef.current.disconnect();
        }

        rootRef.current.replaceChildren();

        const visibleMap = new Map<number, number>();

        observerRef.current = new IntersectionObserver(
          (entries) => {
            if (isScrollingToPageRef.current) return;
            entries.forEach((entry) => {
              const pageNum = Number(
                (entry.target as HTMLElement).dataset.page,
              );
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
            root: rootRef.current.closest(".document-scroller"),
            threshold: [0.1, 0.3, 0.5, 0.8],
          },
        );

        for (let number = 1; number <= pdf.numPages; number += 1) {
          const page = await pdf.getPage(number);
          if (stopped || !rootRef.current) return;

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
          rootRef.current.appendChild(wrapper);

          if (observerRef.current) {
            observerRef.current.observe(wrapper);
          }

          await page.render({ canvas, canvasContext: context, viewport })
            .promise;
        }
      } catch (err) {
        console.error("PDF 렌더링 오류:", err);
      }
    })();

    return () => {
      stopped = true;
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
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
