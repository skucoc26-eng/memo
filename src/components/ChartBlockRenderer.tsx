import type { ChartConfig } from "./SmartInsertModal";

interface ChartBlockRendererProps {
  config: ChartConfig;
  onEdit: () => void;
}

export function ChartBlockRenderer({ config, onEdit }: ChartBlockRendererProps) {
  const {
    type = "bar",
    title = "시각화 그래프",
    xAxisLabel = "X축",
    yAxisLabel = "Y축",
    xValues = ["A", "B", "C"],
    yValues = [30, 60, 90],
    stepSize = 20,
    colorTheme = "coral",
  } = config;

  const maxY = Math.max(...yValues, 10);
  const roundedMaxY = Math.ceil(maxY / stepSize) * stepSize || 100;

  // Y축 눈금 파악
  const yTicks: number[] = [];
  for (let val = 0; val <= roundedMaxY; val += stepSize) {
    yTicks.push(val);
  }

  // 테마 색상 그라데이션 지정
  const themeColors = {
    coral: { main: "#ff6b57", fill: "rgba(255, 107, 87, 0.25)", grad: ["#ff6b57", "#fe8c00"] },
    blue: { main: "#3b82f6", fill: "rgba(59, 130, 246, 0.25)", grad: ["#3b82f6", "#60a5fa"] },
    emerald: { main: "#10b981", fill: "rgba(16, 185, 129, 0.25)", grad: ["#10b981", "#34d399"] },
    purple: { main: "#8b5cf6", fill: "rgba(139, 92, 246, 0.25)", grad: ["#8b5cf6", "#a78bfa"] },
  }[colorTheme] || { main: "#ff6b57", fill: "rgba(255, 107, 87, 0.25)", grad: ["#ff6b57", "#fe8c00"] };

  const svgWidth = 560;
  const svgHeight = 220;
  const paddingLeft = 50;
  const paddingBottom = 40;
  const paddingTop = 20;
  const paddingRight = 20;

  const chartAreaWidth = svgWidth - paddingLeft - paddingRight;
  const chartAreaHeight = svgHeight - paddingTop - paddingBottom;

  // 꺾은선 / 영역 그래프 점좌표 수치 계산
  const points = yValues.map((val, idx) => {
    const x =
      paddingLeft +
      (idx / Math.max(1, yValues.length - 1)) * chartAreaWidth;
    const y =
      paddingTop +
      chartAreaHeight -
      (val / roundedMaxY) * chartAreaHeight;
    return { x, y, val, label: xValues[idx] || `P${idx + 1}` };
  });

  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaD = `${pathD} L ${points.at(-1)?.x ?? 0} ${paddingTop + chartAreaHeight} L ${paddingLeft} ${paddingTop + chartAreaHeight} Z`;

  return (
    <div className="advanced-chart-card" onDoubleClick={onEdit}>
      <div className="chart-card-header">
        <div className="chart-title-lockup">
          <span className="block-badge">
            {type === "bar" && "📊 막대 차트"}
            {type === "line" && "📈 꺾은선 그래프"}
            {type === "area" && "📉 영역 그래프"}
            {type === "pie" && "🥧 원형 차트"}
          </span>
          <h3 className="chart-main-title">{title}</h3>
        </div>
        <button type="button" className="edit-card-btn" onClick={onEdit}>
          ✏️ 팝업 수정
        </button>
      </div>

      {/* SVG 그래프 렌더링 (막대 / 꺾은선 / 영역) */}
      {type !== "pie" ? (
        <div className="svg-chart-wrapper">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="chart-svg">
            <defs>
              <linearGradient id={`grad-${colorTheme}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={themeColors.grad[0]} stopOpacity="0.9" />
                <stop offset="100%" stopColor={themeColors.grad[1]} stopOpacity="0.4" />
              </linearGradient>
              <linearGradient id={`area-grad-${colorTheme}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={themeColors.main} stopOpacity="0.4" />
                <stop offset="100%" stopColor={themeColors.main} stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Y축 그리드 가이드라인 및 눈금 라벨 */}
            {yTicks.map((tick) => {
              const y =
                paddingTop +
                chartAreaHeight -
                (tick / roundedMaxY) * chartAreaHeight;
              return (
                <g key={tick}>
                  <line
                    x1={paddingLeft}
                    y1={y}
                    x2={svgWidth - paddingRight}
                    y2={y}
                    stroke="var(--line)"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={paddingLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="svg-tick-label"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* 1. 막대 차트 (Bar Chart) */}
            {type === "bar" &&
              yValues.map((val, idx) => {
                const barWidth = Math.min(45, chartAreaWidth / yValues.length - 12);
                const stepX = chartAreaWidth / yValues.length;
                const x = paddingLeft + idx * stepX + (stepX - barWidth) / 2;
                const barHeight = (val / roundedMaxY) * chartAreaHeight;
                const y = paddingTop + chartAreaHeight - barHeight;

                return (
                  <g key={idx} className="bar-group">
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      rx={4}
                      fill={`url(#grad-${colorTheme})`}
                    />
                    <text
                      x={x + barWidth / 2}
                      y={y - 6}
                      textAnchor="middle"
                      className="svg-val-label"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

            {/* 2. 영역 그래프 (Area Chart) */}
            {type === "area" && (
              <>
                <path d={areaD} fill={`url(#area-grad-${colorTheme})`} />
                <path
                  d={pathD}
                  fill="none"
                  stroke={themeColors.main}
                  strokeWidth="3"
                />
              </>
            )}

            {/* 3. 꺾은선 그래프 (Line Chart) */}
            {type === "line" && (
              <path
                d={pathD}
                fill="none"
                stroke={themeColors.main}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            )}

            {/* 점 데이터 포인터 (꺾은선 / 영역) */}
            {(type === "line" || type === "area") &&
              points.map((p, idx) => (
                <g key={idx}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="5"
                    fill={themeColors.main}
                    stroke="#fff"
                    strokeWidth="2"
                  />
                  <text
                    x={p.x}
                    y={p.y - 10}
                    textAnchor="middle"
                    className="svg-val-label"
                  >
                    {p.val}
                  </text>
                </g>
              ))}

            {/* X축 카테고리 범주 라벨 */}
            {xValues.map((val, idx) => {
              const stepX = chartAreaWidth / (xValues.length || 1);
              const x =
                type === "bar"
                  ? paddingLeft + idx * stepX + stepX / 2
                  : points[idx]?.x ?? paddingLeft;
              return (
                <text
                  key={idx}
                  x={x}
                  y={svgHeight - 12}
                  textAnchor="middle"
                  className="svg-x-label"
                >
                  {val}
                </text>
              );
            })}
          </svg>
        </div>
      ) : (
        /* 4. 원형 차트 (Pie Chart) */
        <div className="pie-chart-wrapper">
          <div className="pie-legend-list">
            {yValues.map((val, idx) => (
              <div key={idx} className="legend-item">
                <span
                  className="legend-color-dot"
                  style={{
                    opacity: 0.5 + (idx / yValues.length) * 0.5,
                    background: themeColors.main,
                  }}
                />
                <span className="legend-text">
                  <b>{xValues[idx] || `항목 ${idx + 1}`}</b>: {val} (
                  {Math.round((val / (yValues.reduce((a, b) => a + b, 0) || 1)) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 축 이름 정보 바 */}
      <div className="chart-axis-info-bar">
        <span>X축: <b>{xAxisLabel}</b></span>
        <span>Y축 단위: <b>{yAxisLabel}</b> (한 칸당 {stepSize})</span>
      </div>
    </div>
  );
}
