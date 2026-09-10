import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { MathFormulaEditor } from "./MathFormulaEditor";
import {
  SmartInsertModal,
  type ChartConfig,
  type SmartBlockMode,
} from "./SmartInsertModal";
import { ChartBlockRenderer } from "./ChartBlockRenderer";

export type BlockType =
  | "p"
  | "h1"
  | "h2"
  | "h3"
  | "ul"
  | "ol"
  | "todo"
  | "quote"
  | "table"
  | "math"
  | "chart";

export interface NotionBlock {
  id: string;
  type: BlockType;
  content: string;
  checked?: boolean;
  tableData?: string[][];
  chartConfig?: ChartConfig;
}

interface NotionLiveCanvasProps {
  note: string;
  onChangeNote: (newNote: string) => void;
  onSave: () => void;
  onJumpToPage?: (pageNum: number) => void;
  onInsertPdfPin?: () => void;
  onOpenTemplates?: () => void;
  onOpenExportModal?: () => void;
  fontSize?: number;
}

interface SlashMenuItem {
  type: BlockType;
  label: string;
  shortcut: string;
  icon: string;
}

const SLASH_MENU_ITEMS: SlashMenuItem[] = [
  { type: "p", label: "텍스트", shortcut: "Text", icon: "T" },
  { type: "h1", label: "제목 1", shortcut: "#", icon: "H1" },
  { type: "h2", label: "제목 2", shortcut: "##", icon: "H2" },
  { type: "h3", label: "제목 3", shortcut: "###", icon: "H3" },
  { type: "ul", label: "글머리 기호 목록", shortcut: "-", icon: "•" },
  { type: "ol", label: "번호 매기기 목록", shortcut: "1.", icon: "1." },
  { type: "todo", label: "할 일 목록", shortcut: "[]", icon: "☑" },
  { type: "quote", label: "인용 / 콜아웃", shortcut: ">", icon: "”" },
  { type: "table", label: "표 (Table 팝업 설정)", shortcut: "/table", icon: "📅" },
  { type: "math", label: "수식 (Math 팝업 설정)", shortcut: "/math", icon: "📐" },
  { type: "chart", label: "그래프 / 차트 (Chart 팝업)", shortcut: "/chart", icon: "📊" },
];

export function parseMarkdownToBlocks(md: string): NotionBlock[] {
  if (!md) {
    return [{ id: "b-1", type: "p", content: "" }];
  }

  const lines = md.split("\n");
  const blocks: NotionBlock[] = [];
  let i = 0;

  const isTableRow = (str: string) => {
    const trimmed = str.trim();
    return trimmed.startsWith("|");
  };

  const isTableSeparator = (str: string) => {
    const trimmed = str.trim();
    return /^\|(\s*:?-+:?\s*\|)+\s*$/.test(trimmed);
  };

  const parseTableRow = (str: string): string[] => {
    let trimmed = str.trim();
    if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
    if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
    return trimmed.split("|").map((cell) => cell.trim());
  };

  while (i < lines.length) {
    const line = lines[i];
    const id = `b-${i}-${Date.now()}`;

    // 1. 표(Table) 연속 라인 파싱
    if (isTableRow(line)) {
      const tableRows: string[][] = [];
      const startIdx = i;
      while (i < lines.length && isTableRow(lines[i])) {
        const curLine = lines[i];
        if (!isTableSeparator(curLine)) {
          const cells = parseTableRow(curLine);
          if (cells.length > 0) {
            tableRows.push(cells);
          }
        }
        i++;
      }

      const validRows = tableRows.length > 0
        ? tableRows
        : [
            ["구분", "내용", "비고"],
            ["항목 1", "데이터 A", "완료"],
          ];

      blocks.push({
        id: `b-${startIdx}-${Date.now()}`,
        type: "table",
        content: validRows.map((r) => r.join(" | ")).join("\n"),
        tableData: validRows,
      });
      continue;
    }

    // 2. 단일 라인 블록 파싱
    i++;

    if (line.startsWith("# ")) {
      blocks.push({ id, type: "h1", content: line.slice(2) });
    } else if (line.startsWith("## ")) {
      blocks.push({ id, type: "h2", content: line.slice(3) });
    } else if (line.startsWith("### ")) {
      blocks.push({ id, type: "h3", content: line.slice(4) });
    } else if (line.startsWith("- [ ] ")) {
      blocks.push({ id, type: "todo", content: line.slice(6), checked: false });
    } else if (line.startsWith("- [x] ") || line.startsWith("- [X] ")) {
      blocks.push({ id, type: "todo", content: line.slice(6), checked: true });
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      blocks.push({ id, type: "ul", content: line.slice(2) });
    } else if (/^\d+\.\s/.test(line)) {
      blocks.push({ id, type: "ol", content: line.replace(/^\d+\.\s/, "") });
    } else if (line.startsWith("> ")) {
      blocks.push({ id, type: "quote", content: line.slice(2) });
    } else if (line.startsWith("$$") || line.startsWith("```math")) {
      blocks.push({ id, type: "math", content: line.replace(/\$\$/g, "").trim() || "E = mc^2" });
    } else if (line.startsWith("[chart]") || line.startsWith("```chart")) {
      try {
        const jsonStr = line.replace(/\[chart\]\s*/, "").trim();
        const parsed = JSON.parse(jsonStr);
        blocks.push({ id, type: "chart", content: jsonStr, chartConfig: parsed });
      } catch {
        blocks.push({
          id,
          type: "chart",
          content: line,
          chartConfig: {
            type: "bar",
            title: "주차별 학업 성취도 그래프",
            xAxisLabel: "주차별",
            yAxisLabel: "점수 (점)",
            xValues: ["1주차", "2주차", "3주차", "4주차", "5주차"],
            yValues: [60, 75, 85, 70, 95],
            stepSize: 20,
            colorTheme: "coral",
          },
        });
      }
    } else {
      blocks.push({ id, type: "p", content: line });
    }
  }

  return blocks.length > 0 ? blocks : [{ id: "b-1", type: "p", content: "" }];
}

export function serializeBlocksToMarkdown(blocks: NotionBlock[]): string {
  let olCounter = 1;
  return blocks
    .map((b) => {
      if (b.type !== "ol") olCounter = 1;

      switch (b.type) {
        case "h1":
          return `# ${b.content}`;
        case "h2":
          return `## ${b.content}`;
        case "h3":
          return `### ${b.content}`;
        case "ul":
          return `- ${b.content}`;
        case "ol": {
          const res = `${olCounter}. ${b.content}`;
          olCounter += 1;
          return res;
        }
        case "todo":
          return `- [${b.checked ? "x" : " "}] ${b.content}`;
        case "quote":
          return `> ${b.content}`;
        case "math":
          return `$$ ${b.content} $$`;
        case "chart":
          return `[chart] ${b.chartConfig ? JSON.stringify(b.chartConfig) : b.content}`;
        case "table": {
          if (!b.tableData || b.tableData.length === 0) {
            return b.content ? `| ${b.content} |` : "";
          }
          const colCount = Math.max(...b.tableData.map((row) => row.length), 1);
          const header = b.tableData[0] || [];
          const paddedHeader = Array.from({ length: colCount }, (_, idx) => header[idx] ?? "");
          const separator = Array.from({ length: colCount }, () => "---");
          const bodyRows = b.tableData.slice(1);

          const lines = [
            `| ${paddedHeader.join(" | ")} |`,
            `| ${separator.join(" | ")} |`,
            ...bodyRows.map((row) => {
              const paddedRow = Array.from({ length: colCount }, (_, idx) => row[idx] ?? "");
              return `| ${paddedRow.join(" | ")} |`;
            }),
          ];
          return lines.join("\n");
        }
        default:
          return b.content;
      }
    })
    .join("\n");
}

export function NotionLiveCanvas({
  note,
  onChangeNote,
  onJumpToPage,
  onInsertPdfPin,
  onOpenTemplates,
  onOpenExportModal,
  fontSize = 14,
}: NotionLiveCanvasProps) {
  const [blocks, setBlocks] = useState<NotionBlock[]>(() =>
    parseMarkdownToBlocks(note),
  );
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [slashMenu, setSlashMenu] = useState<{
    open: boolean;
    blockId: string;
    filterIndex: number;
    searchQuery: string;
  }>({ open: false, blockId: "", filterIndex: 0, searchQuery: "" });

  // 우클릭 컨텍스트 메뉴 상태
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    blockId: string;
  } | null>(null);

  // 팝업 설정 모달 상태
  const [smartModal, setSmartModal] = useState<{
    open: boolean;
    blockId: string;
    mode: SmartBlockMode;
    initialContent?: string;
    initialTableData?: string[][];
    initialChartConfig?: ChartConfig;
  }>({ open: false, blockId: "", mode: "table" });

  const isInternalUpdate = useRef(false);
  const blockInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const slashMenuRef = useRef<HTMLDivElement | null>(null);

  // 슬래시 메뉴 키보드 화살표 이동 시 선택된 항목으로 자동 스크롤
  useEffect(() => {
    if (!slashMenu.open) return;
    const selectedItem = slashMenuRef.current?.querySelector<HTMLButtonElement>(
      ".slash-menu-item.selected",
    );
    if (selectedItem) {
      selectedItem.scrollIntoView({ block: "nearest" });
    }
  }, [slashMenu.filterIndex, slashMenu.open]);

  useEffect(() => {
    if (isInternalUpdate.current) {
      isInternalUpdate.current = false;
      return;
    }
    setBlocks(parseMarkdownToBlocks(note));
  }, [note]);

  // 바깥 클릭 시 우클릭 메뉴 닫기
  useEffect(() => {
    const handleGlobalClick = () => {
      setContextMenu(null);
    };
    window.addEventListener("click", handleGlobalClick);
    return () => window.removeEventListener("click", handleGlobalClick);
  }, []);

  const updateBlocks = (newBlocks: NotionBlock[]) => {
    setBlocks(newBlocks);
    isInternalUpdate.current = true;
    onChangeNote(serializeBlocksToMarkdown(newBlocks));
  };

  const handleRightClickBlock = (e: React.MouseEvent, blockId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveBlockId(blockId);
    const adjustedX = Math.min(e.clientX, window.innerWidth - 240);
    const adjustedY = Math.min(e.clientY, window.innerHeight - 320);
    setContextMenu({
      x: adjustedX,
      y: adjustedY,
      blockId,
    });
  };

  const handleContentChange = (id: string, text: string) => {
    if (text.startsWith("/")) {
      setSlashMenu({
        open: true,
        blockId: id,
        filterIndex: 0,
        searchQuery: text.slice(1),
      });
    } else if (slashMenu.open && slashMenu.blockId === id) {
      setSlashMenu((prev) => ({ ...prev, open: false }));
    }

    let newType: BlockType | null = null;
    let cleanText = text;

    if (text.startsWith("# ")) {
      newType = "h1";
      cleanText = text.slice(2);
    } else if (text.startsWith("## ")) {
      newType = "h2";
      cleanText = text.slice(3);
    } else if (text.startsWith("### ")) {
      newType = "h3";
      cleanText = text.slice(4);
    } else if (text.startsWith("- ") || text.startsWith("* ")) {
      newType = "ul";
      cleanText = text.slice(2);
    } else if (/^\d+\.\s/.test(text)) {
      newType = "ol";
      cleanText = text.replace(/^\d+\.\s/, "");
    } else if (text.startsWith("> ")) {
      newType = "quote";
      cleanText = text.slice(2);
    } else if (text.startsWith("[] ") || text.startsWith("- [ ] ")) {
      newType = "todo";
      cleanText = text.startsWith("[] ") ? text.slice(3) : text.slice(6);
    } else if (text.startsWith("/table")) {
      openSmartModal(id, "table");
      return;
    } else if (text.startsWith("/math")) {
      openSmartModal(id, "math");
      return;
    } else if (text.startsWith("/chart")) {
      openSmartModal(id, "chart");
      return;
    }

    const nextBlocks = blocks.map((b) => {
      if (b.id !== id) return b;
      return {
        ...b,
        type: newType ?? b.type,
        content: cleanText,
      };
    });

    updateBlocks(nextBlocks);
  };

  const handleKeyDown = (
    e: ReactKeyboardEvent<HTMLElement>,
    index: number,
    block: NotionBlock,
  ) => {
    if (slashMenu.open && slashMenu.blockId === block.id) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSlashMenu((prev) => ({
          ...prev,
          filterIndex: (prev.filterIndex + 1) % SLASH_MENU_ITEMS.length,
        }));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSlashMenu((prev) => ({
          ...prev,
          filterIndex:
            (prev.filterIndex - 1 + SLASH_MENU_ITEMS.length) %
            SLASH_MENU_ITEMS.length,
        }));
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        applySlashCommand(block.id, SLASH_MENU_ITEMS[slashMenu.filterIndex].type);
        return;
      }
      if (e.key === "Escape") {
        setSlashMenu((prev) => ({ ...prev, open: false }));
        return;
      }
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const newId = `b-${Date.now()}`;
      const newBlock: NotionBlock = { id: newId, type: "p", content: "" };
      const nextBlocks = [
        ...blocks.slice(0, index + 1),
        newBlock,
        ...blocks.slice(index + 1),
      ];
      updateBlocks(nextBlocks);

      setTimeout(() => {
        blockInputRefs.current[newId]?.focus();
      }, 0);
    } else if (e.key === "Backspace" && block.content === "") {
      if (block.type !== "p") {
        e.preventDefault();
        updateBlocks(
          blocks.map((b) => (b.id === block.id ? { ...b, type: "p" } : b)),
        );
      } else if (blocks.length > 1) {
        e.preventDefault();
        const prevId = blocks[index - 1]?.id;
        updateBlocks(blocks.filter((b) => b.id !== block.id));
        if (prevId) {
          setTimeout(() => {
            blockInputRefs.current[prevId]?.focus();
          }, 0);
        }
      }
    }
  };

  const openSmartModal = (blockId: string, mode: SmartBlockMode) => {
    const target = blocks.find((b) => b.id === blockId);
    setSmartModal({
      open: true,
      blockId,
      mode,
      initialContent: target?.content,
      initialTableData: target?.tableData,
      initialChartConfig: target?.chartConfig,
    });
    setSlashMenu((prev) => ({ ...prev, open: false }));
  };

  const applySlashCommand = (blockId: string, type: BlockType) => {
    if (type === "table" || type === "math" || type === "chart") {
      openSmartModal(blockId, type);
      return;
    }

    updateBlocks(
      blocks.map((b) => (b.id === blockId ? { ...b, type, content: "" } : b)),
    );
    setSlashMenu((prev) => ({ ...prev, open: false }));
  };

  const handleConfirmSmartModal = (data: {
    content: string;
    tableData?: string[][];
    chartConfig?: ChartConfig;
  }) => {
    const nextBlocks = blocks.map((b) =>
      b.id === smartModal.blockId
        ? {
            ...b,
            type: smartModal.mode,
            content: data.content,
            tableData: data.tableData,
            chartConfig: data.chartConfig,
          }
        : b,
    );

    const activeIdx = blocks.findIndex((b) => b.id === smartModal.blockId);
    const newId = `b-after-${Date.now()}`;
    const newBlock: NotionBlock = { id: newId, type: "p", content: "" };

    const finalBlocks = [
      ...nextBlocks.slice(0, activeIdx + 1),
      newBlock,
      ...nextBlocks.slice(activeIdx + 1),
    ];

    updateBlocks(finalBlocks);

    setTimeout(() => {
      blockInputRefs.current[newId]?.focus();
    }, 50);
  };

  const toggleTodo = (id: string) => {
    updateBlocks(
      blocks.map((b) => (b.id === id ? { ...b, checked: !b.checked } : b)),
    );
  };

  const handleDropText = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedText = e.dataTransfer.getData("text/plain");
    if (!droppedText) return;

    const newId = `b-scrap-${Date.now()}`;
    const scrapBlock: NotionBlock = {
      id: newId,
      type: "quote",
      content: `[인용] ${droppedText}`,
    };
    updateBlocks([...blocks, scrapBlock]);
  };

  const availableTableBlock = blocks.find((b) => b.type === "table" && b.tableData);

  return (
    <div
      className="notion-canvas-wrapper"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDropText}
    >
      <div className="notion-page-canvas">
        {blocks.map((block, index) => {
          const pinMatch = block.content.match(/(?:📌|페이지)?.*?(\d+)\s*(?:p|페이지)/i);
          const pageNum = pinMatch ? parseInt(pinMatch[1], 10) : null;

          return (
            <div
              key={block.id}
              className={`notion-block-row block-${block.type} ${
                activeBlockId === block.id ? "focused" : ""
              }`}
              onContextMenu={(e) => handleRightClickBlock(e, block.id)}
            >
              {block.type === "ul" && <span className="block-bullet">•</span>}
              {block.type === "ol" && (
                <span className="block-number">{index + 1}.</span>
              )}
              {block.type === "todo" && (
                <input
                  type="checkbox"
                  className="block-checkbox"
                  checked={!!block.checked}
                  onChange={() => toggleTodo(block.id)}
                />
              )}
              {block.type === "quote" && <span className="block-quote-bar" />}

              {/* 1. 기본 텍스트 / 제목 / 인용 입력창 */}
              {block.type !== "table" && block.type !== "math" && block.type !== "chart" && (
                <input
                  ref={(el) => {
                    blockInputRefs.current[block.id] = el;
                  }}
                  type="text"
                  className={`notion-block-input input-${block.type} ${
                    block.checked ? "completed-todo" : ""
                  }`}
                  style={block.type === "p" ? { fontSize: `${fontSize}px` } : undefined}
                  value={block.content}
                  placeholder={
                    index === 0 && blocks.length === 1
                      ? "# 제목을 입력하거나 '/'를 눌러 노션 명령어 사용... (우클릭 메뉴 지원)"
                      : ""
                  }
                  onChange={(e) => handleContentChange(block.id, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, index, block)}
                  onFocus={() => setActiveBlockId(block.id)}
                />
              )}

              {/* 2. 📅 표 (Table) 카드 */}
              {block.type === "table" && (
                <div
                  className="notion-table-block smart-card-block"
                  tabIndex={0}
                  onKeyDown={(e) => handleKeyDown(e, index, block)}
                  onDoubleClick={() => openSmartModal(block.id, "table")}
                  title="우클릭 시 메뉴 열림 / 더블클릭 시 팝업 설정 창 열림"
                >
                  <div className="block-card-header">
                    <span className="block-badge">📅 표 (Double Click / 우클릭 수정)</span>
                    <button
                      type="button"
                      className="edit-card-btn"
                      onClick={() => openSmartModal(block.id, "table")}
                    >
                      ✏️ 팝업 수정
                    </button>
                  </div>
                  <table className="interactive-table">
                    <tbody>
                      {(
                        block.tableData || [
                          ["과목명", "교수님", "성적"],
                          ["운영체제", "김교수", "A+"],
                        ]
                      ).map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className={rIdx === 0 ? "th-cell" : ""}>
                              <span>{cell}</span>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 3. 📐 수식 (Math) 카드 */}
              {block.type === "math" && (
                <div
                  className="notion-math-block smart-card-block"
                  tabIndex={0}
                  onKeyDown={(e) => handleKeyDown(e, index, block)}
                  onDoubleClick={() => openSmartModal(block.id, "math")}
                  title="우클릭 시 메뉴 열림 / 더블클릭 시 팝업 수식 편집기 열림"
                >
                  <div className="block-card-header">
                    <span className="block-badge">📐 수식 (Double Click / 우클릭 수정)</span>
                    <button
                      type="button"
                      className="edit-card-btn"
                      onClick={() => openSmartModal(block.id, "math")}
                    >
                      ✏️ 수식 팝업 수정
                    </button>
                  </div>
                  <MathFormulaEditor
                    value={block.content}
                    onChange={(newVal) =>
                      updateBlocks(
                        blocks.map((b) =>
                          b.id === block.id ? { ...b, content: newVal } : b,
                        ),
                      )
                    }
                  />
                </div>
              )}

              {/* 4. 📊 고급 차트 / 그래프 (Chart) 카드 */}
              {block.type === "chart" && (
                <div
                  className="notion-chart-block smart-card-block"
                  tabIndex={0}
                  onKeyDown={(e) => handleKeyDown(e, index, block)}
                  onDoubleClick={() => openSmartModal(block.id, "chart")}
                  title="우클릭 시 메뉴 열림 / 더블클릭 시 팝업 차트 설정 열림"
                >
                  <ChartBlockRenderer
                    config={
                      block.chartConfig || {
                        type: "bar",
                        title: "주차별 학업 성취도 그래프",
                        xAxisLabel: "주차별",
                        yAxisLabel: "점수 (점)",
                        xValues: ["1주차", "2주차", "3주차", "4주차", "5주차"],
                        yValues: [60, 75, 85, 70, 95],
                        stepSize: 20,
                        colorTheme: "coral",
                      }
                    }
                    onEdit={() => openSmartModal(block.id, "chart")}
                  />
                </div>
              )}

              {/* 페이지 연동 📌 핀 뱃지 */}
              {pageNum && onJumpToPage && (
                <button
                  type="button"
                  className="page-pin-badge"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onJumpToPage(pageNum);
                  }}
                  title={`클릭 시 PDF ${pageNum}페이지로 즉시 이동`}
                >
                  📌 {pageNum}p 이동
                </button>
              )}

              {/* 노션 슬래시 ( / ) 팝업 메뉴 */}
              {slashMenu.open && slashMenu.blockId === block.id && (
                <div className="notion-slash-menu" ref={slashMenuRef}>
                  <div className="slash-menu-title">기본 & 스마트 팝업 블록</div>
                  <div className="slash-menu-list">
                    {SLASH_MENU_ITEMS.map((item, menuIdx) => (
                      <button
                        key={item.type}
                        type="button"
                        className={`slash-menu-item ${
                          slashMenu.filterIndex === menuIdx ? "selected" : ""
                        }`}
                        onClick={() => applySlashCommand(block.id, item.type)}
                      >
                        <span className="menu-icon">{item.icon}</span>
                        <span className="menu-label">{item.label}</span>
                        <span className="menu-shortcut">{item.shortcut}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 마우스 우클릭 컨텍스트 메뉴 */}
      {contextMenu && (
        <div
          className="context-menu"
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
          onClick={(e) => e.stopPropagation()}
        >
          {onInsertPdfPin && (
            <button
              type="button"
              onClick={() => {
                onInsertPdfPin();
                setContextMenu(null);
              }}
            >
              📌 PDF 페이지 연동 핀 노트에 삽입
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              openSmartModal(contextMenu.blockId, "math");
              setContextMenu(null);
            }}
          >
            📐 수식 (Math) 팝업 편집기 열기
          </button>
          <button
            type="button"
            onClick={() => {
              openSmartModal(contextMenu.blockId, "table");
              setContextMenu(null);
            }}
          >
            📅 표 (Table) 팝업 편집기 열기
          </button>
          <button
            type="button"
            onClick={() => {
              openSmartModal(contextMenu.blockId, "chart");
              setContextMenu(null);
            }}
          >
            📊 시각화 그래프 (Chart) 팝업 열기
          </button>
          {onOpenTemplates && (
            <button
              type="button"
              onClick={() => {
                onOpenTemplates();
                setContextMenu(null);
              }}
            >
              🎓 대학생 필기 템플릿 열기
            </button>
          )}
          {onOpenExportModal && (
            <button
              type="button"
              onClick={() => {
                onOpenExportModal();
                setContextMenu(null);
              }}
            >
              📄 노트 외부 내보내기 (.md, .pdf, .txt)
            </button>
          )}
          <span className="context-divider" />
          <button
            type="button"
            className="danger"
            onClick={() => {
              updateBlocks(blocks.filter((b) => b.id !== contextMenu.blockId));
              setContextMenu(null);
            }}
          >
            🗑️ 현재 블록 삭제
          </button>
        </div>
      )}

      {/* 스마트 팝업 대화상자 (표, 수식, 차트 HWP 스타일 모달) */}
      <SmartInsertModal
        isOpen={smartModal.open}
        onClose={() => setSmartModal((prev) => ({ ...prev, open: false }))}
        mode={smartModal.mode}
        initialContent={smartModal.initialContent}
        initialTableData={smartModal.initialTableData}
        initialChartConfig={smartModal.initialChartConfig}
        availableTableData={availableTableBlock?.tableData}
        onConfirm={handleConfirmSmartModal}
      />
    </div>
  );
}
