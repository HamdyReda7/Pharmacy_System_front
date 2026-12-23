import { useState } from "react";
import { Outlet } from "react-router-dom";
import useTranslation from "../../../hooks/useTranslation";
import { SettingsProvider } from "../../../context/SettingsContext";
import Sidebar from "./Sidebar/Sidebar";
import Navbar from "./Navbar/Navbar";
import "./DashboardLayout.css";

export default function DashboardLayout() {
  const { language } = useTranslation();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const isRTL = language === "ar";

  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  const toggleMobileSidebar = () => {
    setIsMobileSidebarOpen(!isMobileSidebarOpen);
  };

  const closeMobileSidebar = () => {
    setIsMobileSidebarOpen(false);
  };

  return (
    <SettingsProvider>
      <div 
        className={`dashboard-layout-wrapper ${isSidebarCollapsed ? "is-collapsed" : ""}`}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Sidebar Component */}
        <Sidebar 
          isCollapsed={isSidebarCollapsed} 
          toggleCollapse={toggleSidebar} 
          isMobileOpen={isMobileSidebarOpen}
          closeMobileSidebar={closeMobileSidebar}
        />

        {/* Main Dashboard Section */}
        <div className="dashboard-main-content">
          
          {/* Top Navbar Header */}
          <Navbar toggleMobileSidebar={toggleMobileSidebar} />

          {/* Content Outlet Canvas */}
          <main className="dashboard-content-canvas">
            <Outlet />
          </main>

        </div>

      </div>
    </SettingsProvider>
  );
}
