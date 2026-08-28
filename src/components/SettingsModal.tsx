import { useEffect } from "react";

export interface AppSettings {
  syncScroll: boolean; // 동시 스크롤 여부 (true: 동시, false: 개별)
  fontSize: number; // 노트 폰트 크기 (px)
  autoSaveMs: number; // 자동 저장 간격 (ms)
  defaultFormat: "md" | "txt" | "json";
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  dark: boolean;
  onToggleDark: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  dark,
  onToggleDark,
}: SettingsModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">PREFERENCES</span>
            <h2>COC Note 앱 환경 설정</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="settings-body">
          {/* 스크롤 동기화 설정 */}
          <div className="setting-row">
            <div className="setting-info">
              <h3>📜 뷰어 ↔ 노트 뷰 스크롤 연동</h3>
              <p>PDF/문서 뷰어를 휠 스크롤할 때 오른쪽 메모장도 같이 내려갈지 결정합니다.</p>
            </div>
            <div className="setting-control">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={settings.syncScroll}
                  onChange={(e) => onUpdateSettings({ syncScroll: e.target.checked })}
                />
                <span className="switch-slider" />
              </label>
              <span className="setting-badge">
                {settings.syncScroll ? "동시 스크롤" : "개별 스크롤"}
              </span>
            </div>
          </div>

          {/* 폰트 크기 설정 */}
          <div className="setting-row">
            <div className="setting-info">
              <h3>🔤 필기 노트 글자 크기</h3>
              <p>노션 블록 에디터 내 본문 폰트 크기를 설정합니다.</p>
            </div>
            <div className="setting-control">
              <select
                value={settings.fontSize}
                onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
              >
                <option value={12}>작게 (12px)</option>
                <option value={14}>보통 (14px)</option>
                <option value={16}>크게 (16px)</option>
                <option value={18}>매우 크게 (18px)</option>
              </select>
            </div>
          </div>

          {/* 자동 저장 간격 */}
          <div className="setting-row">
            <div className="setting-info">
              <h3>💾 노트 자동 저장 주기</h3>
              <p>필기 수정 시 백그라운드로 로컬 파일에 저장하는 타이머입니다.</p>
            </div>
            <div className="setting-control">
              <select
                value={settings.autoSaveMs}
                onChange={(e) => onUpdateSettings({ autoSaveMs: Number(e.target.value) })}
              >
                <option value={500}>빠름 (0.5초)</option>
                <option value={700}>권장 (0.7초)</option>
                <option value={1500}>느림 (1.5초)</option>
              </select>
            </div>
          </div>

          {/* 기본 파일 확장자 */}
          <div className="setting-row">
            <div className="setting-info">
              <h3>📄 기본 내보내기 확장자</h3>
              <p>새 노트 저장 시 기본으로 선택될 포맷입니다.</p>
            </div>
            <div className="setting-control">
              <select
                value={settings.defaultFormat}
                onChange={(e) =>
                  onUpdateSettings({ defaultFormat: e.target.value as "md" | "txt" | "json" })
                }
              >
                <option value="md">Markdown (.md)</option>
                <option value="txt">일반 텍스트 (.txt)</option>
                <option value="json">JSON 데이터 (.json)</option>
              </select>
            </div>
          </div>

          {/* 화면 테마 설정 */}
          <div className="setting-row">
            <div className="setting-info">
              <h3>🌙 화면 테마 (다크 모드)</h3>
              <p>다크 테마와 라이트 테마를 전환합니다.</p>
            </div>
            <div className="setting-control">
              <button type="button" className="action-pill-btn" onClick={onToggleDark}>
                {dark ? "☀️ 라이트 모드로 변경" : "🌙 다크 모드로 변경"}
              </button>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <span>설정값은 로컬 스토리지에 자동 저장됩니다.</span>
        </div>
      </div>
    </div>
  );
}
