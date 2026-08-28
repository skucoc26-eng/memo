import { useCallback, useEffect, useState } from "react";

interface ResizableSplitterProps {
  splitRatio: number;
  onRatioChange: (newRatio: number) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export function ResizableSplitter({
  onRatioChange,
  containerRef,
}: ResizableSplitterProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const relativeX = e.clientX - rect.left;
      let ratio = (relativeX / rect.width) * 100;

      // 최소 20%, 최대 80% 범위 제한
      if (ratio < 20) ratio = 20;
      if (ratio > 80) ratio = 80;

      onRatioChange(ratio);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, containerRef, onRatioChange]);

  return (
    <div
      className={`splitter ${isDragging ? "dragging" : ""}`}
      onMouseDown={handleMouseDown}
      title="드래그하여 분할 너비 조절"
    />
  );
}
