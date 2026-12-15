import Navbar, { Sidebar } from "@/components/Navbar";
import { Outlet } from "react-router-dom";

export default function DashboardLayout() {
  return (
    <div className="app-shell">
      <a href="#main-content" className="sr-only top-2 left-2 z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed">Skip to content</a>
      <Sidebar />
      <div className="min-w-0">
        <Navbar />
        <main id="main-content" className="page-wrap" tabIndex={-1}><Outlet /></main>
      </div>
    </div>
  );
}
