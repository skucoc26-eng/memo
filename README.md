# COC Note

Tauri 2 + React + TypeScript + Vite 기반의 데스크톱 노트 앱입니다.

## 개발 환경

- Node.js 22+
- Rust stable (MSVC toolchain)
- Windows WebView2

## 실행

```powershell
npm install
npm run dev:tauri
```

## 검증 및 빌드

```powershell
npm run build
npm run build:tauri
```

생성된 Windows 설치 파일은 `src-tauri/target/release/bundle` 아래에 있습니다.

## 구조

- `src/`: React 프론트엔드
- `src-tauri/`: Rust/Tauri 백엔드
- `기획.md`: 제품 요구사항 정의서# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
