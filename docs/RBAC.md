# RBAC — Permission Guide (Franchisor)

> Hak akses berbasis **menu → submenu → action**. Setiap submenu punya permission `read`; submenu yang punya aksi/tombol juga punya `manage`. Permission user dikirim backend lewat `GET /profile/me` sebagai `permissions: string[]` (slug).

---

## 1. Konsep

| Field / Jenis | Nilai | Keterangan |
|---|---|---|
| `application` | menu | Mis. `b2b`, `purchase`, `report`, `settings` |
| `service` | submenu | Mis. `customer`, `b2b-order`, `supplier` |
| `module` | submenu | Sama dengan `service` |
| `action` | `read` / `manage` | `read` = akses page; `manage` = tombol aksi |
| **slug** | `frontend.<application>.<service>.<module>.<action>` | Contoh: `frontend.b2b.customer.customer.read`, `frontend.b2b.b2b-order.b2b-order.manage` |

Aturan:

- **Submenu read-only** (tanpa aksi, mis. report) **hanya punya `read`** — tidak ada `manage`. Dashboard, halaman Master Data (Item & Catalog), dan halaman report yang tidak punya menu sidebar **tidak perlu permission**.
- **`manage` mencakup akses page**: user dengan `manage` dianggap boleh membuka page (cek akses page = `read` ATAU `manage`). Di form assignment, centang `manage` otomatis mencentang `read`.
- **Super admin**: user tanpa usergroup / tanpa `permissions` → akses semua.
- **Wildcard**: permission `frontend.*` (application `frontend`) memberi akses ke semua permission ber-prefix `frontend.` (semua menu & aksi frontend).
- **Tombol action tanpa `manage` → disembunyikan** (hidden), bukan disabled.
- **Backend tidak menegakkan permission** — semua route backend hanya JWT (`s.Restricted()`). Enforcement menu/route/tombol ada di frontend.

Sumber slug: tabel `permission` di `backend/franchisor` (`src/permission.go` + migration `20261008000000_page_permission`).

---

## 2. Sumber data permission user

`GET /profile/me` → `User.permissions: string[]` → disimpan di session (`state.auth.session.user.permissions`).

```ts
// src/services/types/auth.ts
export interface User {
  // ...
  permissions?: string[]; // undefined/null = super admin
  is_superuser: boolean;
}
```

Permission di-resolve dari permission ID usergroup/user → slug saat login / profile. Perubahan permission pada usergroup otomatis disinkronkan ke semua user di usergroup tersebut (`users.permissions`). Setelah permission diubah, user perlu **re-login** agar JWT ter-update.

---

## 3. Daftar menu & submenu

Format slug: `frontend.<menu>.<submenu>.<submenu>.<read|manage>`.

| Menu (`application`) | Submenu (`service`/`module`) | Permission | Route |
|---|---|---|---|
| warehouse | delivery-plan | read + manage | `/warehouse/delivery-plan*` |
| warehouse | receiving-plan | read + manage | `/warehouse/receiving-plan*`, `/warehouse/receiving*` |
| central-kitchen | order | read + manage | `/central-kitchen*` |
| b2b | customer | read + manage | `/customer` |
| b2b | b2b-order | read + manage | `/b2b/order*` |
| finance | withdrawal | read + manage | `/withdrawal` |
| finance | topup | read + manage | `/outlet-topup` |
| purchase | supplier | read + manage | `/purchase/supplier*` |
| purchase | purchase-order | read + manage | `/purchase/order*` |
| settings | franchise | read + manage | `/franchise*` |
| settings | topup-bonus | read + manage | `/setting/member/topup-bonus` |
| settings | user | read + manage | `/user` |
| settings | usergroup | read + manage | `/usergroup` |
| settings | outlet | read + manage | `/setting/outlet` |
| settings | pos-category | read + manage | `/setting/pos/category` |
| settings | pos-menu | read + manage | `/setting/pos/menu*` |
| settings | pos-payment | read + manage | `/setting/pos/payment` |
| report | outlet | read | `/report/outlet*` |
| report | b2b-settlement | read | `/report/b2b/settlement*` |
| report | b2b-product-sales | read | `/report/b2b/product-sales` |
| report | b2b-product-item | read | `/report/b2b/product-item` |
| report | material-sales | read | `/report/inventory/material-sales` |
| report | warehouse-stock | read | `/report/inventory/warehouse-stock` |
| report | membership | read | `/report/membership*` |

---

## 4. Implementasi frontend

### 4.1 Konstanta — `src/utils/permissions.ts`

```ts
export const MENU = {
  b2bOrder: "frontend.b2b.b2b-order.b2b-order.read",
  customer: "frontend.b2b.customer.customer.read",
  // ...
} as const;

export const manageSlug = (slug: string) => slug.replace(/\.read$/, ".manage");
```

### 4.2 Helper — `src/utils/permission.ts`

```ts
hasPageAccess(perms, slug)  // read ATAU manage
useCanRead(slug)            // akses page (sidebar + route guard)
useCanManage(slug)          // tombol aksi (<slug>.manage)
```

### 4.3 Guard & sidebar

- **`PermissionGuard`** (`src/components/app/guards/PermissionGuard.tsx`) — cek `read` atau `manage` untuk route.
- **Sidebar** (`AuthorizedLayout.tsx`) — item disaring pakai `hasPageAccess(userPermissions, item.permission)`.
- **`resolveDefaultRoute`** — halaman pertama yang `hasPageAccess`-nya true.

### 4.4 Pola gating tombol (di PAGE)

```tsx
const canManage = useCanManage(MENU.b2bOrder);

{canManage && (
  <Button variant="primary" onClick={() => navigate("/b2b/order/create")}>
    Create
  </Button>
)}
```

---

## 5. Form assignment permission

`GET /permission` mengembalikan permission grouped per (application, service, module). Form `UserGroupForm` / `UserPermissionForm` menampilkan accordion **Menu** (`application`) berisi baris **Submenu** (`service`/`module`) dengan checkbox `read` dan — jika submenu ber-aksi — `manage`. `manage` otomatis mencentang `read`.
