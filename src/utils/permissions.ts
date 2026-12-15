/**
 * Permission slug constants — single source of truth.
 *
 * Permission berbasis MENU/SUBMENU (lihat docs/RBAC.md):
 * - application = menu (mis. b2b, purchase, report, settings)
 * - service     = submenu (mis. customer, b2b-order)
 * - module      = submenu (sama dengan service)
 * - read    : `frontend.<menu>.<submenu>.<submenu>.read`   → akses page (sidebar + route guard)
 * - manage  : `frontend.<menu>.<submenu>.<submenu>.manage` → aksi/tombol (hanya page yang punya aksi)
 *
 * Slug berasal dari seed tabel `permission` (backend). Jangan invent slug baru.
 */

// ─── Menu/submenu read slugs (application = menu) ────────────────────────────
export const MENU = {
  // B2B
  b2bOrder: "frontend.b2b.b2b-order.b2b-order.read",
  customer: "frontend.b2b.customer.customer.read",
  // Central Kitchen
  salesOrder: "frontend.central-kitchen.order.order.read",
  // Finance
  withdrawal: "frontend.finance.withdrawal.withdrawal.read",
  outletTopup: "frontend.finance.topup.topup.read",
  // Purchase
  supplier: "frontend.purchase.supplier.supplier.read",
  purchaseOrder: "frontend.purchase.purchase-order.purchase-order.read",
  // Warehouse
  deliveryPlan: "frontend.warehouse.delivery-plan.delivery-plan.read",
  receivingPlan: "frontend.warehouse.receiving-plan.receiving-plan.read",
  // Report (hanya submenu yang ada di sidebar)
  reportOutlet: "frontend.report.outlet.outlet.read",
  reportB2BSettlement: "frontend.report.b2b-settlement.b2b-settlement.read",
  reportB2BProductSales: "frontend.report.b2b-product-sales.b2b-product-sales.read",
  reportB2BProductItem: "frontend.report.b2b-product-item.b2b-product-item.read",
  reportMembership: "frontend.report.membership.membership.read",
  reportInventoryMaterialSales:
    "frontend.report.material-sales.material-sales.read",
  reportWarehouseStock: "frontend.report.warehouse-stock.warehouse-stock.read",
  // Settings
  outlet: "frontend.settings.outlet.outlet.read",
  posCategory: "frontend.settings.pos-category.pos-category.read",
  posMenu: "frontend.settings.pos-menu.pos-menu.read",
  posPayment: "frontend.settings.pos-payment.pos-payment.read",
  topupBonus: "frontend.settings.topup-bonus.topup-bonus.read",
  user: "frontend.settings.user.user.read",
  usergroup: "frontend.settings.usergroup.usergroup.read",
  franchise: "frontend.settings.franchise.franchise.read",
} as const;

export type MenuSlug = (typeof MENU)[keyof typeof MENU];

/** Slug manage untuk sebuah page read slug. */
export const manageSlug = (slug: string): string =>
  slug.replace(/\.read$/, ".manage");
