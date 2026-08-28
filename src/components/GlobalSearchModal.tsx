import { useEffect, useRef, useState } from "react";
import type { Tab } from "./PdfViewer";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  tabs: Tab[];
  notes: Record<string, string>;
  onSelectTab: (tabId: string) => void;
}

interface SearchMatchResult {
  tabId: string;
  tabName: string;
  tabType: string;
  lineNum: number;
  snippet: string;
}

export function GlobalSearchModal({
  isOpen,
  onClose,
  tabs,
  notes,
  onSelectTab,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // 모든 노트 텍스트에서 키워드 실시간 검색
  const results: SearchMatchResult[] = [];
  if (query.trim()) {
    const q = query.toLowerCase();
    tabs.forEach((tab) => {
      const text = notes[tab.id] ?? "";
      const lines = text.split("\n");
      lines.forEach((line, idx) => {
        if (line.toLowerCase().includes(q)) {
          results.push({
            tabId: tab.id,
            tabName: tab.name,
            tabType: tab.type,
            lineNum: idx + 1,
            snippet: line.trim() || tab.name,
          });
        }
      });
    });
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter" && results[selectedIndex]) {
      e.preventDefault();
      onSelectTab(results[selectedIndex].tabId);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content global-search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="quick-search-header">
          <span className="search-modal-icon">🔍</span>
          <input
            ref={inputRef}
            type="text"
            className="global-search-input"
            placeholder="모든 노트 내용 또는 키워드 검색... (예: 알고리즘, 중간고사)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="search-results-list">
          {query.trim() && results.length === 0 && (
            <div className="empty-search-results">
              '<b>{query}</b>'에 대한 검색 결과가 없습니다.
            </div>
          )}

          {!query.trim() && (
            <div className="search-hint-box">
              <span>💡 검색어를 입력하여 모든 필기 노트와 문서 내용을 빠르게 찾아보세요.</span>
            </div>
          )}

          {results.map((res, idx) => (
            <div
              key={`${res.tabId}-${res.lineNum}-${idx}`}
              className={`search-result-row ${selectedIndex === idx ? "selected" : ""}`}
              onClick={() => {
                onSelectTab(res.tabId);
                onClose();
              }}
            >
              <span className="result-type-badge">{res.tabType}</span>
              <div className="result-info">
                <div className="result-file-name">
                  {res.tabName} <small>Line {res.lineNum}</small>
                </div>
                <div className="result-snippet">{res.snippet}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="modal-footer">
          <span>단축키: ↑↓ 이동 | Enter 선택 | Esc 닫기</span>
        </div>
      </div>
    </div>
  );
}
