/**
 * Check if user has required permission
 * @param userPermissions - Array of permission slugs from user's usergroup
 * @param requiredPermission - Permission slug to check
 * @returns boolean - true if user has permission OR if user has no usergroup (super admin)
 */
const matchesPermission = (granted: string, required: string): boolean => {
  if (granted === "*" || granted === required) return true;
  if (granted.endsWith(".*")) {
    return required.startsWith(granted.slice(0, -1));
  }
  return false;
};

export const hasPermission = (
  userPermissions: string[] | undefined,
  requiredPermission: string
): boolean => {
  // Jika user tidak punya usergroup (undefined/null), berarti super admin - akses semua
  if (userPermissions === undefined || userPermissions === null) {
    return true;
  }

  // Jika array kosong, berarti tidak punya permission
  if (userPermissions.length === 0) {
    return false;
  }

  return userPermissions.some((perm) =>
    matchesPermission(perm, requiredPermission)
  );
};

/**
 * Check if user has any of the required permissions (OR logic)
 * @param userPermissions - Array of permission slugs from user's usergroup
 * @param requiredPermissions - Array of permission slugs to check
 * @returns boolean - true if user has any permission OR if user has no usergroup (super admin)
 */
export const hasAnyPermission = (
  userPermissions: string[] | undefined,
  requiredPermissions: string[]
): boolean => {
  // Jika user tidak punya usergroup (undefined/null), berarti super admin - akses semua
  if (userPermissions === undefined || userPermissions === null) {
    return true;
  }

  // Jika array kosong, berarti tidak punya permission
  if (userPermissions.length === 0) {
    return false;
  }

  return requiredPermissions.some((required) =>
    userPermissions.some((granted) => matchesPermission(granted, required))
  );
};

/**
 * Check if user has all required permissions (AND logic)
 * @param userPermissions - Array of permission slugs from user's usergroup
 * @param requiredPermissions - Array of permission slugs to check
 * @returns boolean - true if user has all permissions OR if user has no usergroup (super admin)
 */
export const hasAllPermissions = (
  userPermissions: string[] | undefined,
  requiredPermissions: string[]
): boolean => {
  // Jika user tidak punya usergroup (undefined/null), berarti super admin - akses semua
  if (userPermissions === undefined || userPermissions === null) {
    return true;
  }

  // Jika array kosong, berarti tidak punya permission
  if (userPermissions.length === 0) {
    return false;
  }

  return requiredPermissions.every((required) =>
    userPermissions.some((granted) => matchesPermission(granted, required))
  );
};

import { useAppSelector } from "@/hooks";
import { MENU, manageSlug, type MenuSlug } from "./permissions";
import type { User } from "@/services/types/auth";

/**
 * Hook: ambil permission slugs dari session user.
 * @returns undefined = super admin (akses semua); [] = tidak punya permission.
 */
export const useUserPermissions = (): string[] | undefined => {
  return useAppSelector((s) => s.auth.session?.user?.permissions);
};

/**
 * Hook: cek apakah user adalah superuser (flag is_superuser dari /profile/me).
 * Superuser bisa mengelola semua brand & mengakses halaman khusus superuser.
 */
export const useIsSuperuser = (): boolean => {
  return useAppSelector((s) => s.auth.session?.user?.is_superuser ?? false);
};

/**
 * Hook: tipe franchisor dari session user (relasi yang di-embed backend).
 * @returns "outlet" | "mitra" | undefined
 */
export const useFranchisorType = (): "outlet" | "mitra" | undefined => {
  return useAppSelector((s) => s.auth.session?.user?.franchisor?.type);
};

/**
 * Hook: apakah user memiliki franchisor_id (brand-scoped user).
 * Dipakai untuk menyembunyikan halaman global (mis. Franchise, Supplier, dll).
 */
export const useHasFranchisor = (): boolean => {
  return useAppSelector((s) => !!s.auth.session?.user?.franchisor_id);
};

/**
 * Hook: akses halaman khusus Mitra (Withdrawal/Topup).
 * Tampil utk superuser ATAU user dgn franchisor.type === "mitra".
 */
export const useIsMitraAccess = (): boolean => {
  return useAppSelector((s) => {
    const user = s.auth.session?.user;
    if (user?.is_superuser) return true;
    return user?.franchisor?.type === "mitra";
  });
};

/**
 * Cek akses page: user punya `<page>.read` ATAU `<page>.manage`
 * (manage dianggap boleh membuka page).
 * Super admin (permissions undefined/null) → selalu true.
 */
export const hasPageAccess = (
  userPermissions: string[] | undefined,
  pageSlug: string
): boolean => {
  return (
    hasPermission(userPermissions, pageSlug) ||
    hasPermission(userPermissions, manageSlug(pageSlug))
  );
};

/** Cek akses page untuk salah satu slug (OR). */
export const hasAnyPageAccess = (
  userPermissions: string[] | undefined,
  pageSlugs: string[]
): boolean => {
  if (userPermissions === undefined || userPermissions === null) {
    return true;
  }
  return pageSlugs.some((slug) =>
    hasPageAccess(userPermissions, slug)
  );
};

/**
 * Hook: cek user boleh akses page (read atau manage).
 * @param slug - Slug read page (MENU.*).
 */
export const useCanRead = (slug: string): boolean =>
  hasPageAccess(useUserPermissions(), slug);

/**
 * Hook: cek user boleh akses salah satu page (OR).
 */
export const useCanReadAny = (slugs: string[]): boolean =>
  hasAnyPageAccess(useUserPermissions(), slugs);

/**
 * Hook: cek user punya permission manage page.
 * @param slug - Slug read page (MENU.*); suffix `.read` diganti `.manage`.
 */
export const useCanManage = (slug: string): boolean =>
  hasPermission(useUserPermissions(), manageSlug(slug));

/**
 * Urutan prioritas halaman default (pertama yang diizinkan user dipakai).
 * Sesuai urutan menu sidebar — dashboard di depan kalau diizinkan.
 */
export const ROUTE_BY_PERMISSION: Array<{ slug: MenuSlug; path: string }> = [
  { slug: MENU.b2bOrder, path: "/b2b/order" },
  { slug: MENU.customer, path: "/customer" },
  { slug: MENU.withdrawal, path: "/withdrawal" },
  { slug: MENU.outletTopup, path: "/outlet-topup" },
  { slug: MENU.supplier, path: "/purchase/supplier" },
  { slug: MENU.purchaseOrder, path: "/purchase/order" },
  { slug: MENU.deliveryPlan, path: "/warehouse/delivery-plan" },
  { slug: MENU.receivingPlan, path: "/warehouse/receiving-plan" },
  { slug: MENU.reportOutlet, path: "/report/outlet" },
  { slug: MENU.reportB2BSettlement, path: "/report/b2b/settlement" },
  { slug: MENU.reportB2BProductSales, path: "/report/b2b/product-sales" },
  { slug: MENU.reportB2BProductItem, path: "/report/b2b/product-item" },
  { slug: MENU.reportInventoryMaterialSales, path: "/report/inventory/material-sales" },
  { slug: MENU.reportWarehouseStock, path: "/report/inventory/warehouse-stock" },
  { slug: MENU.reportMembership, path: "/report/membership" },
  { slug: MENU.posPayment, path: "/setting/pos/payment" },
  { slug: MENU.topupBonus, path: "/setting/member/topup-bonus" },
  { slug: MENU.user, path: "/user" },
  { slug: MENU.usergroup, path: "/usergroup" },
];

/**
 * Route default user: pertama yang diizinkan permission-nya.
 * Super admin (tanpa permission list) → dashboard.
 * User tanpa slug dashboard tetap dapat redirect valid (bukan loop ke dashboard).
 */
export function resolveDefaultRoute(
  user: Pick<User, "permissions"> | null | undefined,
): string {
  const perms = user?.permissions;
  if (perms === undefined || perms === null) {
    return "/dashboard"; // super admin
  }
  return (
    ROUTE_BY_PERMISSION.find((r) => hasPageAccess(perms, r.slug))?.path ??
    "/dashboard"
  );
}
