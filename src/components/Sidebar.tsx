interface SidebarProps {
  currentPage: string;
  onPageChange: (page: "dashboard" | "jobs" | "essays" | "data-management") => void;
}

// 사이드바 및 페이지 이동 메뉴
export default function Sidebar({
  currentPage,
  onPageChange,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="logo">Jobiary</div>

      <nav className="navigation">
        <button
          className={`nav-item ${currentPage === "dashboard" ? "active" : ""}`}
          onClick={() => onPageChange("dashboard")}
        >
          홈
        </button>

        <button
          className={`nav-item ${currentPage === "jobs" ? "active" : ""}`}
          onClick={() => onPageChange("jobs")}
        >
          채용공고 관리
        </button>

        <button
          className={`nav-item ${currentPage === "essays" ? "active" : ""}`}
          onClick={() => onPageChange("essays")}
        >
          자기소개서 관리
        </button>
        <button
          className={`nav-item data-management-nav ${currentPage === "data-management" ? "active" : ""}`}
          onClick={() => onPageChange("data-management")}
        >
          데이터 관리
        </button>
      </nav>
    </aside>
  );
}
