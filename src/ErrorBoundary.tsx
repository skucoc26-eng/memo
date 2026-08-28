import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("React Error Boundary 감지:", error, errorInfo);
  }

  private handleReset = () => {
    localStorage.clear();
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            backgroundColor: "#f8f6f2",
            fontFamily: "system-ui, sans-serif",
            color: "#333",
          }}
        >
          <div
            style={{
              maxWidth: "500px",
              padding: "30px",
              backgroundColor: "#fff",
              borderRadius: "12px",
              boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
              textAlign: "center",
            }}
          >
            <h2 style={{ color: "#e86e5d", marginTop: 0 }}>
              ⚠️ 앱 로딩 중 오류가 발생했습니다
            </h2>
            <p style={{ fontSize: "14px", color: "#666", lineHeight: 1.6 }}>
              {this.state.error?.message || "알 수 없는 에러가 발생했습니다."}
            </p>
            <div style={{ marginTop: "24px", display: "flex", gap: "12px", justifyContent: "center" }}>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  padding: "10px 20px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: "#e86e5d",
                  color: "#fff",
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
              >
                새로고침
              </button>
              <button
                type="button"
                onClick={this.handleReset}
                style={{
                  padding: "10px 20px",
                  borderRadius: "6px",
                  border: "1px solid #ccc",
                  backgroundColor: "#fff",
                  color: "#555",
                  cursor: "pointer",
                }}
              >
                캐시 데이터 초기화
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
