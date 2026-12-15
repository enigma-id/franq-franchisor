import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useHasFranchisor } from "@/utils/permission";

interface NoFranchisorGuardProps {
  /** Redirect target saat user punya franchisor_id. Default "/dashboard". */
  fallbackUrl?: string;
  children: React.ReactNode;
}

/**
 * Route guard halaman global (HO): user dengan franchisor_id tidak boleh akses.
 */
export const NoFranchisorGuard: React.FC<NoFranchisorGuardProps> = ({
  fallbackUrl = "/dashboard",
  children,
}) => {
  const hasFranchisor = useHasFranchisor();
  const location = useLocation();

  if (hasFranchisor) {
    if (location.pathname === fallbackUrl) {
      return null;
    }
    return <Navigate to={fallbackUrl} replace />;
  }

  return <>{children}</>;
};

export default NoFranchisorGuard;
