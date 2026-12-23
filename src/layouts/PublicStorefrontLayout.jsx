import { Outlet } from "react-router-dom";
import FloatingContactButtons from "../components/FloatingContactButtons/FloatingContactButtons";

/**
 * Shared layout for Public Storefront routes only.
 * Mounts global storefront Floating Action Buttons once without rendering
 * them on auth pages (login/forgot-password/etc.) or role dashboards.
 */
export default function PublicStorefrontLayout() {
  return (
    <>
      <Outlet />
      <FloatingContactButtons />
    </>
  );
}
