# 🎓 COC Note (대학생 통합 강의 필기 & 문서 뷰어 앱)

> **Tauri 2 + React 19 + TypeScript + Vite** 기반의 대학생 전용 스마트 강의 필기 & PDF/HWP 문서 뷰어 데스크톱 애플리케이션입니다.

---

## 🌟 주요 특징 (Key Features)

### 1. 📄 멀티 포맷 교안 뷰어 & 스플릿 뷰 (Split View)
- **PDF & HWP(한글) 문서 지원**: 강의 교안, 시험 족보, 실습 가이드를 왼쪽에 띄워놓고 필기 가능
- **드래그 비율 조절**: 뷰어와 메모장 사이의 분할선 비율을 자유롭게 드래그하여 조절
- **선명한 HWP 디코더**: 다크모드에서도 한자/바이너리 깨짐 없이 순수 한글 본문 100% 선명 렌더링

### 2. ✨ 노션 스타일 단일 라이브 캔버스 (Notion Live Canvas)
- **실시간 인라인 서식 변환**: `#`(제목1), `##`(제목2), `-`(글머리 기호), `1.`(번호 목록), `[]`(체크리스트), `>`(인용) 입력 시 그 자리에서 즉시 노션 블록으로 변환
- **슬래시 (`/`) 명령어 팝업 메뉴**: 키보드로 `/`를 눌러 원하는 블록을 빠르게 추가

### 3. 📌 PDF 페이지 연동 핀 (Page Bookmark Pin)
- **단축키**: `Ctrl + Shift + P`
- 필기 노트에 `📌 PDF 12p 이동` 핀을 생성하여, 클릭 시 **좌측 PDF 뷰어가 해당 페이지로 자동 스크롤 이동**

### 4. 📐 대학생 원클릭 수식 툴바 & KaTeX 렌더러
- **원클릭 수식 키보드 툴바**: 복잡한 LaTeX 코드를 외우지 않고 클릭 한 번으로 수식 완성
  - 🎓 **미적분**: `∫ 정적분`, `d/dx 미분`, `lim 극한`, `∑ 급수`, `Notice 편미분`
  - 📊 **통계 & 확률**: `X̄ 표본평균`, `σ² 분산`, `μ 모평균`, `P(A|B)`, `N(μ,σ²) 정규분포`, `Z 점수`
  - 📐 **대수 / 분수**: `a/b 분수`, `√x 루트`, `x² 지수`, `xₙ 아래첨자`, `±`
  - 🔢 **행렬 & 벡터**: `[2x2 행렬]`, `v⃗ 벡터`
- **KaTeX 실시간 렌더링**: 전공 서적과 동일한 수학 수식이 라이브로 렌더링

### 5. 📊 고급 시각화 차트 에디터
- **4대 그래프 유형 지원**: 📊 막대 차트, 📈 꺾은선 그래프, 📉 영역 그래프, 🥧 원형 차트
- **X축 & Y축 커스텀**: X축 이름/범류, Y축 이름/단위 및 한 칸당 눈금 단위(5, 10, 20, 50, 100) 설정
- **📅 표 데이터 자동 연동**: 노트에 작성해 둔 표(Table)의 데이터를 버튼 한 번으로 끌어와 그래프 생성

### 6. 📅 HWP 스타일 표 (Table) 팝업 모달
- 행(줄), 열(칸) 자유 조절 및 더블클릭 시 팝업 설정 창이 다시 떠서 언제든 재수정 가능
- 카드 위에서 `Enter`키를 누르면 아래에 새로운 필기 줄(`p`)이 즉시 자동 생성되어 연속 필기 보장

### 7. 🎓 대학생 맞춤 필기 템플릿 모달
- **단축키**: `Ctrl + Shift + T`
- 강의 노트 양식, 코넬 노트(Cornell Note), 시험/과제 체크리스트, 실습 보고서 양식 원클릭 적용

### 8. 📂 IDE 스타일 영구 보관 파일 탐색기
- 한 번 추가한 모든 PDF, HWP, 필기 노티는 앱 종료 후에도 **사이드바 탐색기에 영구 보관**
- 특정 폴더 선택 시 하위 디렉터리 전체를 보여주는 IDE 워크스페이스 트리뷰 제공

### 9. 💾 안전한 앱 내부 저장 & 외부 내보내기 (Export Modal)
- **내부 저장소**: 매번 파일 창이 뜨지 않고 앱 내부 저장소(localStorage/DB)에 안전하게 자동 저장
- **내보내기 (`Ctrl + E`)**: 마크다운(`.md`), PDF/인쇄(`.pdf`), 텍스트(`.txt`) 파일로 필요할 때만 명시적 추출

---

## ⌨️ 키보드 단축키 안내 (Shortcuts)

| 단축키 | 기능 설명 |
| :--- | :--- |
| `Ctrl + N` | 새 마크다운 노트 탭 생성 |
| `Ctrl + W` | 현재 활성화된 탭 닫기 |
| `Ctrl + S` | 앱 내부 저장소에 안전 저장 (✓ 저장됨 알림) |
| `Ctrl + K` / `Ctrl + Shift + F` | 전역 키워드 / 노트 통합 검색 모달 |
| `Ctrl + Shift + P` | 현재 PDF 페이지 연동 핀 📌 노트에 삽입 |
| `Ctrl + Shift + T` | 대학생 필기 템플릿 모달 열기 |
| `Ctrl + E` | 외부 파일 내보내기 모달 (.md, .pdf, .txt) |
| `Ctrl + D` | 다크 모드 / 라이트 모드 전환 |
| `/` | 노션 블록 명령어 팝업 메뉴 |

---

## 🛠️ 기술 스택 (Tech Stack)

- **Frontend Core**: React 19, TypeScript 6, Vite 8
- **Desktop Runtime**: Tauri 2 (Rust / Windows WebView2)
- **Styling**: Vanilla CSS (CSS Design Tokens, Glassmorphism, Responsive Dark/Light System)
- **Libraries**:
  - `KaTeX`: 수학 수식 실시간 LaTeX 렌더링
  - `hwp.js`: 한글(HWP) 문서 뷰어 & UTF-16LE 텍스트 디코더
  - `pdfjs-dist`: PDF 문서 렌더링 & 페이지 스크롤 추적

---

## 🚀 실행 및 빌드 방법 (Getting Started)

### 개발 서버 실행

```powershell
# 프로젝트 루트 폴더에서 내장 Node.js 도구로 실행
.\.tools\node\npm.cmd run dev:tauri
```

### 프로덕션 검증 & 빌드

```powershell
# TypeScript 및 Vite 번들러 검증
.\.tools\node\npm.cmd run build

# Windows 데스크톱 설치 파일 (.msi / .exe) 생성
.\.tools\node\npm.cmd run build:tauri
```

생성된 실행 파일은 `src-tauri/target/release/bundle/` 경로에 저장됩니다.

---

## 📂 프로젝트 구조 (Project Structure)

```text
memo/
├── src/
│   ├── components/
│   │   ├── NotionLiveCanvas.tsx      # 노션 블록 에디터 & 라이브 캔버스
│   │   ├── MathFormulaEditor.tsx     # KaTeX 수식 원클릭 툴바 & 렌더러
│   │   ├── SmartInsertModal.tsx       # HWP 스타일 수식/표/차트 팝업 대화상자
│   │   ├── ChartBlockRenderer.tsx    # 4대 시각화 그래프 SVG 렌더러
│   │   ├── HwpViewer.tsx             # 한글(HWP) 뷰어 & 텍스트 정밀 디코더
│   │   ├── PdfViewer.tsx             # PDF 뷰어 & 페이지 자동 스크롤 연동
│   │   ├── Sidebar.tsx               # IDE 폴더 탐색기 & 영구 보관 보관함
│   │   ├── GlobalSearchModal.tsx     # 전역 키워드 / 노트 통합 검색
│   │   ├── TemplateModal.tsx         # 대학생 강의 필기 템플릿
│   │   ├── SettingsModal.tsx         # 스크롤 동기화 & 앱 환경 설정
│   │   └── ExportModal.tsx           # 마크다운 / PDF / TXT 내보내기 모달
│   ├── MultiTabWorkspace.tsx         # 워크스페이스 탭 관리 및 전역 단축키
│   ├── App.css                       # 테마 시스템 및 프리미엄 CSS 스타일
│   └── main.tsx                      # React 에포크 엔트리 포인트
├── src-tauri/                        # Rust Tauri 2 데스크톱 백엔드
├── index.html                        # 메인 HTML (Google Fonts 구비)
└── README.md                         # 제품 안내 설명서
```
