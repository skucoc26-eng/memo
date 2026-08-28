import { useEffect, useRef, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

interface MathFormulaEditorProps {
  value: string;
  onChange: (newValue: string) => void;
}

interface MathSymbolGroup {
  category: string;
  symbols: {
    label: string;
    latex: string;
    description: string;
  }[];
}

const MATH_PRESETS: MathSymbolGroup[] = [
  {
    category: "🎓 미적분 (Calculus)",
    symbols: [
      { label: "∫ 정적분", latex: "\\int_{0}^{1} f(x) dx", description: "정적분 기호" },
      { label: "d/dx 미분", latex: "\\frac{d}{dx} f(x)", description: "도함수 미분" },
      { label: "lim 극한", latex: "\\lim_{x \\to \\infty} f(x)", description: "극한 기호" },
      { label: "∑ 급수", latex: "\\sum_{k=1}^{n} a_k", description: "합/급수 기호" },
      { label: "∂ 편미분", latex: "\\frac{\\partial f}{\\partial x}", description: "다변수 편미분" },
    ],
  },
  {
    category: "📊 통계 & 확률 (Statistics)",
    symbols: [
      { label: "X̄ 평균", latex: "\\bar{X}", description: "표본 평균" },
      { label: "σ² 분산", latex: "\\sigma^2", description: "모분산" },
      { label: "μ 모평균", latex: "\\mu", description: "모평균" },
      { label: "P(A|B)", latex: "P(A \\mid B)", description: "조건부 확률" },
      { label: "N(μ,σ²)", latex: "N(\\mu, \\sigma^2)", description: "정규분포" },
      { label: "Z 점수", latex: "Z = \\frac{X - \\mu}{\\sigma / \\sqrt{n}}", description: "표준 정규 분포 Z점수" },
    ],
  },
  {
    category: "📐 분수 / 루트 / 대수",
    symbols: [
      { label: "a/b 분수", latex: "\\frac{a}{b}", description: "분수 형태" },
      { label: "√x 루트", latex: "\\sqrt{x}", description: "제곱근" },
      { label: "ⁿ√x n제곱근", latex: "\\sqrt[n]{x}", description: "n제곱근" },
      { label: "x² 지수", latex: "x^{2}", description: "상단 지수" },
      { label: "xₙ 아래첨자", latex: "x_{n}", description: "하단 첨자" },
      { label: "±", latex: "\\pm", description: "플러스 마이너스" },
    ],
  },
  {
    category: "🔢 행렬 & 벡터 (Matrices)",
    symbols: [
      { label: "[2x2 행렬]", latex: "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}", description: "2x2 행렬" },
      { label: "v⃗ 벡터", latex: "\\vec{v}", description: "벡터 표시" },
    ],
  },
];

export function MathFormulaEditor({ value, onChange }: MathFormulaEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState(0);
  const [latexError, setLatexError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    try {
      setLatexError(false);
      const mathStr = value.trim() || "f(x) = \\int_0^\\infty x^2 dx";
      katex.render(mathStr, containerRef.current, {
        displayMode: true,
        throwOnError: false,
      });
    } catch {
      setLatexError(true);
    }
  }, [value]);

  const handleInsertSymbol = (latex: string) => {
    if (!value.trim()) {
      onChange(latex);
    } else {
      onChange(`${value} ${latex}`);
    }
  };

  return (
    <div className="math-editor-container">
      <div className="block-badge">📐 수식 에디터 (KaTeX Formula Editor)</div>

      {/* 1. 수식 라이브 렌더링 결과 미리보기 */}
      <div className={`math-render-box ${latexError ? "error" : ""}`}>
        <div ref={containerRef} className="katex-rendered-output" />
      </div>

      {/* 2. 대학생 원클릭 수식 툴바 (미적분, 통계, 분수, 행렬 카테고리) */}
      <div className="math-palette-toolbar">
        <div className="math-cat-tabs">
          {MATH_PRESETS.map((grp, idx) => (
            <button
              key={grp.category}
              type="button"
              className={`cat-tab-btn ${activeCategory === idx ? "active" : ""}`}
              onClick={() => setActiveCategory(idx)}
            >
              {grp.category}
            </button>
          ))}
        </div>

        <div className="math-symbols-grid">
          {MATH_PRESETS[activeCategory].symbols.map((sym) => (
            <button
              key={sym.label}
              type="button"
              className="symbol-btn"
              onClick={() => handleInsertSymbol(sym.latex)}
              title={`${sym.description}: 클릭 시 수식에 추가 (${sym.latex})`}
            >
              {sym.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. 수식 LaTeX 텍스트 수정 input */}
      <div className="math-input-wrapper">
        <input
          type="text"
          className="math-text-input"
          value={value}
          placeholder="LaTeX 수식 직접 입력 (예: f(x) = \frac{a}{b})"
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}
