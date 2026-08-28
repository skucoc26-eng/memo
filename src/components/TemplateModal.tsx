import { useEffect } from "react";

interface TemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyTemplate: (templateContent: string) => void;
}

interface TemplateItem {
  id: string;
  title: string;
  icon: string;
  description: string;
  content: string;
}

const TEMPLATES: TemplateItem[] = [
  {
    id: "lecture",
    title: "강의 노트 템플릿",
    icon: "🎓",
    description: "강의명, 주차, 핵심 요약 및 질의응답을 구획화한 기본 강의 노트",
    content: `# 🎓 [강의명] 1주차 강의 노트

> **교수님:** 
> **일시:** 2026년 
> **핵심 주제:** 

---

## 📌 1. 오늘 강의 학습 목표
- [ ] 첫 번째 학습 목표
- [ ] 두 번째 학습 목표

## 📝 2. 주요 강의 내용 필기
- 

## ❓ 3. 질의응답 및 이해가 부족한 부분
- 

## 💡 4. 한 줄 요약
- 
`,
  },
  {
    id: "cornell",
    title: "코넬 노트 (Cornell Note)",
    icon: "📝",
    description: "키워드 단서(Cue), 상세 필기(Notes), 하단 요약(Summary) 3단계 필기법",
    content: `# 📝 [강의명] 코넬 필기 노트

> **단서 / 핵심 키워드 (Cue Column)**
> - 키워드 1: 
> - 키워드 2: 

---

## 📝 상세 필기 내용 (Notes)
- 

---

## 💡 요약 정리 (Summary)
- 오늘 배운 내용 전체 3줄 요약:
  1. 
  2. 
`,
  },
  {
    id: "exam",
    title: "시험 / 과제 체크리스트",
    icon: "✅",
    description: "시험 범위, D-Day, 복습 횟수 및 할 일 관리 템플릿",
    content: `# ✅ [과목명] 중간/기말고사 대비 체크리스트

> **시험 일시 / D-Day:** 
> **시험 범위:** 

---

## 📚 주차별 복습 체크
- [ ] 1주차 복습 (1회차 / 2회차 / 3회차)
- [ ] 2주차 복습 (1회차 / 2회차 / 3회차)
- [ ] 3주차 복습 (1회차 / 2회차 / 3회차)

## 🎯 제출 과제 목록
- [ ] 과제 1: 
- [ ] 과제 2: 
`,
  },
  {
    id: "lab",
    title: "실습 / 실험 보고서",
    icon: "🔬",
    description: "실습 목표, 코드/절차, 결과 분석 및 고찰 작성 양식",
    content: `# 🔬 [실습명] 실습 보고서

> **실습 일시:** 
> **담당 교수님 / 조교님:** 

---

## 🎯 1. 실습 목적
- 

## 💻 2. 코드 / 수행 절차
> 

## 📊 3. 결과 및 고찰
- 
`,
  },
];

export function TemplateModal({
  isOpen,
  onClose,
  onApplyTemplate,
}: TemplateModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content template-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">TEMPLATES</span>
            <h2>대학생 스마트 필기 템플릿</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="template-grid">
          {TEMPLATES.map((tmpl) => (
            <div
              key={tmpl.id}
              className="template-card"
              onClick={() => {
                onApplyTemplate(tmpl.content);
                onClose();
              }}
            >
              <span className="template-icon">{tmpl.icon}</span>
              <div className="template-info">
                <h3>{tmpl.title}</h3>
                <p>{tmpl.description}</p>
              </div>
              <button type="button" className="select-tmpl-btn">
                적용 ➔
              </button>
            </div>
          ))}
        </div>

        <div className="modal-footer">
          <span>단축키: Esc (닫기)</span>
        </div>
      </div>
    </div>
  );
}
