import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useIsSuperuser, useHasFranchisor } from "@/utils/permission";

interface NonSuperuserGuardProps {
  /** Redirect utk superuser. Default "/franchise". */
  superuserFallbackUrl?: string;
  children: React.ReactNode;
}

/**
 * Halaman brand yang hanya utk user NON-superuser dengan franchisor_id.
 * Superuser / user tanpa franchisor_id → redirect ke fallback (default /franchise).
 */
export const NonSuperuserGuard: React.FC<NonSuperuserGuardProps> = ({
  superuserFallbackUrl = "/franchise",
  children,
}) => {
  const isSuperuser = useIsSuperuser();
  const hasFranchisor = useHasFranchisor();
  const location = useLocation();

  if (isSuperuser || !hasFranchisor) {
    if (location.pathname === superuserFallbackUrl) {
      return null;
    }
    return <Navigate to={superuserFallbackUrl} replace />;
  }

  return <>{children}</>;
};

export default NonSuperuserGuard;
