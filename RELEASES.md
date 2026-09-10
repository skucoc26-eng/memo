# COC Note 릴리즈 및 버전 관리 대장 (RELEASES.md)

이 문서는 **COC Note** 데스크톱 애플리케이션의 버전별 변경 사항, 릴리즈 태그, 배포 아티팩트 및 설치 가이드를 관리합니다.

---

## 릴리즈 버전 목록

| 버전 | 태그 | 릴리즈 일자 | 주요 변경점 및 상태 | 인스톨러 파일 |
|:---:|:---:|:---:|:---|:---|
| **v0.1.0** | `v0.1.0` | 2026-09-10 | 첫 번째 클로즈드 베타 (보안 강화, 표 데이터 무결성, PDF 가상화) | `COC Note_0.1.0_x64_en-US.msi` |

---

## [v0.1.0-beta] - 2026-09-10

### 🚀 첫 번째 공식 베타 배포 (First Beta Release)
COC Note의 첫 공식 Windows 설치 패키지(`MSI`) 배포 버전입니다. 대학생 강의 필기 통합 환경을 제공하며, 보안 및 데이터 안전성 검증을 마쳤습니다.

### 🛡️ 주요 개선 및 보안 패치 내역
1. **보안 강화 (Security & CSP)**
   - 인쇄/PDF 내보내기 시 XSS 스크립트 실행 취약점 차단 (`escapeHtml` 적용)
   - Tauri 웹뷰의 Content Security Policy(CSP) 엄격 복원
2. **데이터 무결성 (Data Integrity & Tables)**
   - 노션 라이브 캔버스 표(Table) 마크다운 파서 및 직렬화 전면 개편
   - 원시 모드(Raw Mode) 전환 및 앱 재실행 시 사용자 표 데이터 100% 보존
3. **사용자 경험 (UX & Shortcuts)**
   - 탭이 없는 상태에서 템플릿 적용 시 빈 키에 기록되던 비동기 레이스 컨디션 해결
   - 에디터 툴바에 선택된 포맷(`MD` / `TXT` / `JSON`) 즉시 파일 저장 연동
   - `Ctrl+E` (선택 포맷 빠른 내보내기), `Ctrl+Shift+E` (전체 포맷 모달) 단축키 중복 충돌 해결
   - PDF 뷰어 우클릭 컨텍스트 메뉴에서 `📌 Np 핀 노트에 추가` 정상 연동
4. **성능 및 안정성 (Performance)**
   - 대용량 PDF 듀얼 옵저버 기반 가상화(지연 렌더링) 및 뷰포트 외 캔버스 메모리 회수 적용
   - 페이지별 실제 규격(Per-Page Viewport) 크기 자동 보정으로 스크롤 점프 방지
   - `settings.autoSaveMs` 디바운스 적용으로 타이핑 중 불필요한 스토리지 I/O 병목 제거
   - 스토리지 파싱 에러 시 전체 데이터 삭제 방지 및 안전 백업 키 보존

---

## 💻 Windows 설치 및 실행 가이드 (Beta 테스터용)

### 1. 다운로드 및 설치
1. GitHub 저장소의 [Releases 탭](https://github.com/qqqqdh/memo/releases) 또는 배포된 `COC Note_0.1.0_x64_en-US.msi` 파일을 다운로드합니다.
2. 다운로드한 `.msi` 파일을 실행합니다.

### 2. Windows SmartScreen (PC 보호) 안내
* 본 빌드는 클로즈드 베타 버전으로, 아직 상용 EV 코드 사이닝 인증서가 적용되지 않았습니다.
* 설치 실행 시 파란색 **"Windows의 PC 보호 (Microsoft Defender SmartScreen)"** 경고창이 나타날 수 있습니다.
* **해결 방법**:
  1. 경고창 중앙의 **[추가 정보]** 링크를 클릭합니다.
  2. 우측 하단에 나타나는 **[실행]** 버튼을 클릭하여 설치를 계속 진행하시면 됩니다.

---

## 📦 버전 릴리즈 관리 규칙 (Versioning Policy)

- **Semantic Versioning** 규칙을 준수합니다 (`vMAJOR.MINOR.PATCH`).
  - `MAJOR`: 대규모 UI 전면 개편 또는 아키텍처 파괴적 변경
  - `MINOR`: 신규 기능 추가 (예: 클라우드 동기화, 신규 뷰어 등)
  - `PATCH`: 버그 수정, 보안 패치, 성능 최적화
- 모든 릴리즈 시 `package.json`과 `src-tauri/tauri.conf.json`의 버전을 일치시키고, 본 문서(`RELEASES.md`)에 변경 사항을 기록한 뒤 Git Tag(`vX.Y.Z`)를 발행합니다.
