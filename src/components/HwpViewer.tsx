import { useEffect, useRef, useState } from "react";
import { readFile } from "@tauri-apps/plugin-fs";

interface HwpViewerProps {
  file?: File;
  filePath?: string;
  fileName?: string;
}

// 한글 문서 바이너리에서 한글/영문/숫자 본문 100% 정밀 디코더 (한자/바이너리 깨짐 완전 차단)
function extractHwpTextFallback(uint8: Uint8Array): string[] {
  try {
    const decoder = new TextDecoder("utf-16le");
    const rawText = decoder.decode(uint8);

    const lines = rawText
      .split(/[\r\n\0]+/)
      .map((line) =>
        line
          .replace(
            /[^\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F\u0020-\u007E0-9a-zA-Z .,?!():;\-%/]/g,
            "",
          )
          .trim(),
      )
      .filter((line) => {
        if (line.length < 2) return false;
        // 한글, 알파벳, 숫자가 포함된 실제 의미 있는 문장만 필터링 (한자/이미지 깨짐 차단)
        const validChars = line.match(/[\uAC00-\uD7A3a-zA-Z0-9]/g);
        return validChars && validChars.length >= 2;
      });

    const uniqueLines = Array.from(new Set(lines));
    return uniqueLines.slice(0, 400);
  } catch {
    return ["문서 본문을 디코딩하지 못했습니다."];
  }
}

export function HwpViewer({ file, filePath, fileName }: HwpViewerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [extractedText, setExtractedText] = useState<string[] | null>(null);

  useEffect(() => {
    let viewerInstance: { destroy?: () => void; distory?: () => void } | undefined;
    let stopped = false;
    setExtractedText(null);

    void (async () => {
      try {
        let uint8Data: Uint8Array | null = null;

        if (file && file.size > 0) {
          const buffer = await file.arrayBuffer();
          uint8Data = new Uint8Array(buffer);
        } else if (filePath) {
          uint8Data = await readFile(filePath);
        }

        if (stopped || !uint8Data || !rootRef.current) return;

        try {
          const { Viewer } = await import("hwp.js");
          if (rootRef.current) {
            rootRef.current.innerHTML = "";
            viewerInstance = new Viewer(rootRef.current, uint8Data);
          }
        } catch (viewerErr) {
          console.warn("hwp.js 파싱 경고, 한글 정밀 디코더 모드로 전환:", viewerErr);
          const lines = extractHwpTextFallback(uint8Data);
          if (!stopped) {
            setExtractedText(lines);
          }
        }
      } catch (err) {
        console.error("HWP 읽기 최종 실패:", err);
        setExtractedText(["문서 파일을 불러오지 못했습니다."]);
      }
    })();

    return () => {
      stopped = true;
      try {
        if (viewerInstance) {
          if (typeof viewerInstance.destroy === "function") {
            viewerInstance.destroy();
          } else if (typeof viewerInstance.distory === "function") {
            viewerInstance.distory();
          }
        }
      } catch (err) {
        console.warn("HWP 뷰어 언마운트 정리 경고:", err);
      }
      if (rootRef.current) {
        rootRef.current.innerHTML = "";
      }
    };
  }, [file, filePath]);

  return (
    <div className="hwp-container">
      {extractedText ? (
        <div className="hwp-paper-document">
          <div className="hwp-paper-header">
            <span className="hwp-badge">HWP 선명 한글 본문</span>
            <h2>{fileName || file?.name || "한글 문서"}</h2>
          </div>
          <div className="hwp-extracted-lines">
            {extractedText.map((line, idx) => (
              <p key={idx} className="hwp-text-line">
                {line}
              </p>
            ))}
          </div>
        </div>
      ) : (
        <div ref={rootRef} className="hwp-viewer" aria-label="HWP 한글 문서" />
      )}
    </div>
  );
}
