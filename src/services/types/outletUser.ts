export type OutletUserRole = "cashier" | "manager";

export interface OutletUserRow {
  id: string;
  outlet_id: string;
  username: string;
  name: string;
  role: OutletUserRole | string;
  is_active: boolean;
  last_activity_at: string;
  created_at: string;
}

export interface OutletUserCreateRequest {
  username: string;
  password: string;
  confirm_password: string;
  name: string;
  role: OutletUserRole;
}

export interface OutletUserUpdateRequest {
  name: string;
  role: OutletUserRole;
  password?: string;
  confirm_password?: string;
}
