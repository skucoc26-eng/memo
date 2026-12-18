# COC Note

강의 자료를 보면서 필기하는 데스크톱 앱입니다. 왼쪽에 PDF나 HWP 자료를 열고 오른쪽에서 노트를 작성합니다. 탭마다 자료와 필기가 함께 전환됩니다.

## 강의 자료와 노트 연결하기

1. PDF를 열고 필요한 페이지에서 우클릭합니다.
2. 페이지 핀을 추가하면 현재 탭의 노트에 이동 링크가 생깁니다.
3. 복습할 때 링크를 눌러 해당 페이지로 돌아갑니다.

[PDF 뷰어](src/components/PdfViewer.tsx) · [탭과 노트 관리](src/MultiTabWorkspace.tsx)

## 편집과 저장

- 빈 줄에 `/`를 입력하고 방향키와 Enter로 명령을 고릅니다.
- 수식 도구에서 KaTeX 수식을 입력하고 표나 막대·꺾은선·영역·원형 차트를 추가할 수 있습니다.
- 강의 필기 템플릿으로 새 노트를 시작할 수 있습니다. 앱 내부 저장과 외부 파일 내보내기는 따로 동작합니다.

## 단축키

| 단축키 | 기능 설명 |
| :--- | :--- |
| `Ctrl + N` | 새 마크다운 노트 탭 생성 |
| `Ctrl + W` | 현재 활성화된 탭 닫기 |
| `Ctrl + S` | 앱 내부 저장소에 안전 저장 (✓ 저장됨 알림) |
| `Ctrl + K` / `Ctrl + Shift + F` | 전역 키워드 / 노트 통합 검색 모달 |
| `Ctrl + Shift + P` | 현재 PDF 페이지 연동 핀 📌 노트에 삽입 |
| `Ctrl + Shift + T` | 대학생 필기 템플릿 모달 열기 |
| `Ctrl + E` | 설정한 형식으로 바로 내보내기 |
| `Ctrl + Shift + E` | 내보내기 창 열기 |
| `Ctrl + D` | 다크 모드 / 라이트 모드 전환 |
| `/` | 노션 블록 명령어 팝업 메뉴 |

---

## 기술 스택

- **Frontend Core**: React 19, TypeScript 6, Vite 8
- **Desktop Runtime**: Tauri 2 (Rust / Windows WebView2)
- **Styling**: Vanilla CSS (CSS Design Tokens, Glassmorphism, Responsive Dark/Light System)
- **Libraries**:
  - `KaTeX`: 수학 수식 실시간 LaTeX 렌더링
  - `hwp.js`: 한글(HWP) 문서 뷰어 & UTF-16LE 텍스트 디코더
  - `pdfjs-dist`: PDF 문서 렌더링 & 페이지 스크롤 추적

---

## 실행 및 빌드 방법

### 개발 서버 실행

Windows용 스크립트는 `.tools/node/`의 Node.js를 사용합니다. 데스크톱 빌드에는 Rust와 Tauri 2 개발 환경이 필요합니다. [실행 스크립트](package.json)를 확인하세요.

```powershell
.\.tools\node\npm.cmd install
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

## 프로젝트 구조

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
│   └── main.tsx                      # React 진입점
├── src-tauri/                        # Rust Tauri 2 데스크톱 백엔드
├── index.html                        # 메인 HTML (Google Fonts 구비)
└── README.md                         # 제품 안내 설명서
```
