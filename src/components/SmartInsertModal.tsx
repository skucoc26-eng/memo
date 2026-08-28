import { useEffect, useState } from "react";
import { MathFormulaEditor } from "./MathFormulaEditor";

export type SmartBlockMode = "table" | "math" | "chart";

export interface ChartConfig {
  type: "bar" | "line" | "pie" | "area";
  title: string;
  xAxisLabel: string;
  yAxisLabel: string;
  xValues: string[];
  yValues: number[];
  stepSize: number;
  colorTheme: "coral" | "blue" | "emerald" | "purple";
}

interface SmartInsertModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: SmartBlockMode;
  initialContent?: string;
  initialTableData?: string[][];
  initialChartConfig?: ChartConfig;
  availableTableData?: string[][]; // 표 데이터 가져오기 연동용
  onConfirm: (data: {
    content: string;
    tableData?: string[][];
    chartConfig?: ChartConfig;
  }) => void;
}

export function SmartInsertModal({
  isOpen,
  onClose,
  mode,
  initialContent = "",
  initialTableData,
  initialChartConfig,
  availableTableData,
  onConfirm,
}: SmartInsertModalProps) {
  // 수식 상태
  const [mathFormula, setMathFormula] = useState(initialContent || "f(x) = \\int_0^\\infty x^2 dx");

  // 고급 차트 설정 상태
  const [chartConfig, setChartConfig] = useState<ChartConfig>(() => {
    if (initialChartConfig) return initialChartConfig;
    return {
      type: "bar",
      title: "주차별 학업 성취도 그래프",
      xAxisLabel: "주차 (Week)",
      yAxisLabel: "점수 (점)",
      xValues: ["1주차", "2주차", "3주차", "4주차", "5주차"],
      yValues: [60, 75, 85, 70, 95],
      stepSize: 20,
      colorTheme: "coral",
    };
  });

  const [xValuesInput, setXValuesInput] = useState(
    chartConfig.xValues.join(", "),
  );
  const [yValuesInput, setYValuesInput] = useState(
    chartConfig.yValues.join(", "),
  );

  // 표 상태 (기본 3x3)
  const [tableRows, setTableRows] = useState(initialTableData?.length || 3);
  const [tableCols, setTableCols] = useState(initialTableData?.[0]?.length || 3);
  const [tableGrid, setTableGrid] = useState<string[][]>(() => {
    if (initialTableData && initialTableData.length > 0) return initialTableData;
    return [
      ["과목명", "교수님", "성적"],
      ["운영체제", "김교수", "95"],
      ["자료구조", "이교수", "88"],
    ];
  });

  useEffect(() => {
    if (isOpen) {
      if (mode === "math") {
        setMathFormula(initialContent || "f(x) = \\int_0^\\infty x^2 dx");
      } else if (mode === "chart") {
        if (initialChartConfig) {
          setChartConfig(initialChartConfig);
          setXValuesInput(initialChartConfig.xValues.join(", "));
          setYValuesInput(initialChartConfig.yValues.join(", "));
        }
      } else if (mode === "table") {
        if (initialTableData && initialTableData.length > 0) {
          setTableGrid(initialTableData);
          setTableRows(initialTableData.length);
          setTableCols(initialTableData[0].length);
        }
      }
    }
  }, [isOpen, mode, initialContent, initialTableData, initialChartConfig]);

  // 작성된 표 데이터에서 차트 값 자동 연동 가져오기
  const handleImportDataFromTable = () => {
    const sourceTable = availableTableData || tableGrid;
    if (!sourceTable || sourceTable.length < 2) {
      alert("연동할 표 데이터가 없습니다.");
      return;
    }

    const headers = sourceTable[0];
    const xColName = headers[0] || "항목";
    const yColName = headers[1] || "수치";

    const xVals: string[] = [];
    const yVals: number[] = [];

    for (let i = 1; i < sourceTable.length; i += 1) {
      const row = sourceTable[i];
      if (row[0]) xVals.push(row[0]);
      const num = parseFloat(row[1]);
      yVals.push(!isNaN(num) ? num : Math.floor(Math.random() * 50) + 50);
    }

    setChartConfig((prev) => ({
      ...prev,
      title: `${xColName} - ${yColName} 시각화 차트`,
      xAxisLabel: xColName,
      yAxisLabel: yColName,
      xValues: xVals,
      yValues: yVals,
    }));
    setXValuesInput(xVals.join(", "));
    setYValuesInput(yVals.join(", "));
  };

  const handleResizeTable = (rows: number, cols: number) => {
    const r = Math.max(1, Math.min(10, rows));
    const c = Math.max(1, Math.min(6, cols));
    setTableRows(r);
    setTableCols(c);

    const newGrid: string[][] = [];
    for (let i = 0; i < r; i += 1) {
      const row: string[] = [];
      for (let j = 0; j < c; j += 1) {
        row.push(tableGrid[i]?.[j] ?? (i === 0 ? `열 ${j + 1}` : `내용 ${i}-${j + 1}`));
      }
      newGrid.push(row);
    }
    setTableGrid(newGrid);
  };

  const handleTableCellChange = (rIdx: number, cIdx: number, val: string) => {
    setTableGrid((prev) =>
      prev.map((row, r) =>
        row.map((cell, c) => (r === rIdx && c === cIdx ? val : cell)),
      ),
    );
  };

  const handleSubmit = () => {
    if (mode === "math") {
      onConfirm({ content: mathFormula });
    } else if (mode === "chart") {
      const xArr = xValuesInput.split(",").map((s) => s.trim()).filter(Boolean);
      const yArr = yValuesInput
        .split(",")
        .map((s) => parseFloat(s.trim()))
        .filter((n) => !isNaN(n));

      const updatedConfig: ChartConfig = {
        ...chartConfig,
        xValues: xArr.length > 0 ? xArr : ["A", "B", "C"],
        yValues: yArr.length > 0 ? yArr : [30, 60, 90],
      };

      onConfirm({
        content: JSON.stringify(updatedConfig),
        chartConfig: updatedConfig,
      });
    } else if (mode === "table") {
      onConfirm({
        content: "표 데이터",
        tableData: tableGrid,
      });
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content smart-insert-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">SMART BLOCK SETTINGS</span>
            <h2>
              {mode === "math" && "📐 수식 설정 (HWP 수식 편집기)"}
              {mode === "table" && "📅 표 설정 (HWP 표 만들기)"}
              {mode === "chart" && "📊 시각화 그래프 설정 (고급 차트 에디터)"}
            </h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="smart-modal-body">
          {/* 1. 📐 수식 설정 */}
          {mode === "math" && (
            <MathFormulaEditor value={mathFormula} onChange={setMathFormula} />
          )}

          {/* 2. 📅 표 설정 */}
          {mode === "table" && (
            <div className="table-modal-editor">
              <div className="table-config-row">
                <label>
                  줄(행):
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={tableRows}
                    onChange={(e) => handleResizeTable(Number(e.target.value), tableCols)}
                  />
                </label>
                <label>
                  칸(열):
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={tableCols}
                    onChange={(e) => handleResizeTable(tableRows, Number(e.target.value))}
                  />
                </label>
                <span className="hint-text">* 더블클릭으로 언제든 수정할 수 있습니다.</span>
              </div>

              <div className="table-grid-preview">
                <table className="interactive-table">
                  <tbody>
                    {tableGrid.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className={rIdx === 0 ? "th-cell" : ""}>
                            <input
                              type="text"
                              value={cell}
                              onChange={(e) =>
                                handleTableCellChange(rIdx, cIdx, e.target.value)
                              }
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. 📊 고급 차트 / 그래프 설정 */}
          {mode === "chart" && (
            <div className="chart-modal-advanced">
              {/* 차트 형식 선택 */}
              <div className="chart-type-selector">
                <span className="setting-label font-bold">그래프 형식:</span>
                <div className="type-buttons">
                  <button
                    type="button"
                    className={`chart-type-btn ${chartConfig.type === "bar" ? "active" : ""}`}
                    onClick={() => setChartConfig((p) => ({ ...p, type: "bar" }))}
                  >
                    📊 막대 차트
                  </button>
                  <button
                    type="button"
                    className={`chart-type-btn ${chartConfig.type === "line" ? "active" : ""}`}
                    onClick={() => setChartConfig((p) => ({ ...p, type: "line" }))}
                  >
                    📈 꺾은선 그래프
                  </button>
                  <button
                    type="button"
                    className={`chart-type-btn ${chartConfig.type === "area" ? "active" : ""}`}
                    onClick={() => setChartConfig((p) => ({ ...p, type: "area" }))}
                  >
                    📉 영역 그래프
                  </button>
                  <button
                    type="button"
                    className={`chart-type-btn ${chartConfig.type === "pie" ? "active" : ""}`}
                    onClick={() => setChartConfig((p) => ({ ...p, type: "pie" }))}
                  >
                    🥧 원형 차트
                  </button>
                </div>
              </div>

              {/* 작성된 표 데이터 연동 버튼 */}
              <div className="import-table-bar">
                <button
                  type="button"
                  className="action-pill-btn"
                  onClick={handleImportDataFromTable}
                  title="작성된 표에서 X축/Y축 데이터를 자동으로 끌어옵니다"
                >
                  📅 작성한 표 데이터 자동 연동
                </button>
                <span className="hint-text">* 표의 1열을 X축, 2열 수치를 Y축 데이터로 가져옵니다.</span>
              </div>

              {/* 차트 제목 및 축 라벨 설정 */}
              <div className="chart-inputs-grid">
                <label className="chart-input-group">
                  <span>차트 제목:</span>
                  <input
                    type="text"
                    value={chartConfig.title}
                    onChange={(e) => setChartConfig((p) => ({ ...p, title: e.target.value }))}
                  />
                </label>

                <div className="chart-input-row">
                  <label className="chart-input-group">
                    <span>X축 이름 (범주):</span>
                    <input
                      type="text"
                      value={chartConfig.xAxisLabel}
                      placeholder="예: 주차별, 월별"
                      onChange={(e) => setChartConfig((p) => ({ ...p, xAxisLabel: e.target.value }))}
                    />
                  </label>
                  <label className="chart-input-group">
                    <span>Y축 이름 (단위):</span>
                    <input
                      type="text"
                      value={chartConfig.yAxisLabel}
                      placeholder="예: 점수(점), 매출액"
                      onChange={(e) => setChartConfig((p) => ({ ...p, yAxisLabel: e.target.value }))}
                    />
                  </label>
                </div>

                <label className="chart-input-group">
                  <span>X축 데이터 목록 (쉼표 구분):</span>
                  <input
                    type="text"
                    value={xValuesInput}
                    placeholder="1월, 2월, 3월, 4월, 5월"
                    onChange={(e) => {
                      setXValuesInput(e.target.value);
                      const arr = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
                      setChartConfig((p) => ({ ...p, xValues: arr }));
                    }}
                  />
                </label>

                <label className="chart-input-group">
                  <span>Y축 수치 값 목록 (쉼표 구분):</span>
                  <input
                    type="text"
                    value={yValuesInput}
                    placeholder="20, 50, 75, 60, 90"
                    onChange={(e) => {
                      setYValuesInput(e.target.value);
                      const nums = e.target.value
                        .split(",")
                        .map((s) => parseFloat(s.trim()))
                        .filter((n) => !isNaN(n));
                      setChartConfig((p) => ({ ...p, yValues: nums }));
                    }}
                  />
                </label>

                <div className="chart-input-row">
                  <label className="chart-input-group">
                    <span>Y축 한 칸당 눈금 단위:</span>
                    <select
                      value={chartConfig.stepSize}
                      onChange={(e) =>
                        setChartConfig((p) => ({ ...p, stepSize: Number(e.target.value) }))
                      }
                    >
                      <option value={5}>5 단위</option>
                      <option value={10}>10 단위</option>
                      <option value={20}>20 단위</option>
                      <option value={50}>50 단위</option>
                      <option value={100}>100 단위</option>
                    </select>
                  </label>

                  <label className="chart-input-group">
                    <span>테마 색상:</span>
                    <select
                      value={chartConfig.colorTheme}
                      onChange={(e) =>
                        setChartConfig((p) => ({
                          ...p,
                          colorTheme: e.target.value as "coral" | "blue" | "emerald" | "purple",
                        }))
                      }
                    >
                      <option value="coral">🔥 코랄 오렌지</option>
                      <option value="blue">🌊 오션 블루</option>
                      <option value="emerald">🌿 에메랄드 그린</option>
                      <option value="purple">💜 비올렛 바이올렛</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer modal-actions-footer">
          <span className="modal-hint-label">
            💡 더블클릭하면 언제든 그래프 설정을 다시 변경할 수 있습니다.
          </span>
          <button type="button" className="save-button" onClick={handleSubmit}>
            ↵ 노트에 그래프/표 삽입 완료
          </button>
        </div>
      </div>
    </div>
  );
}
