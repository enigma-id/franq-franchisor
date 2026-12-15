import React, { useState } from "react";
import { Input, Select } from "@/components/ui";
import { useAppSelector } from "@/hooks";
import type { OutletUserRole, OutletUserRow } from "@/services/types/outletUser";

export interface OutletKasirFormValues {
  username?: string;
  name: string;
  role: OutletUserRole;
  password?: string;
  confirm_password?: string;
}

const ROLE_OPTIONS = [
  { label: "Kasir", value: "cashier" },
  { label: "Manager", value: "manager" },
];

interface OutletKasirFormProps {
  id?: string;
  mode: "create" | "edit";
  initialData?: OutletUserRow | null;
  onSubmit: (data: OutletKasirFormValues) => void;
}

export const OutletKasirForm: React.FC<OutletKasirFormProps> = ({
  id = "outlet-kasir-form",
  mode,
  initialData,
  onSubmit,
}) => {
  const isEdit = mode === "edit";
  const FormState = useAppSelector((s) => s.form);

  const [username, setUsername] = useState(initialData?.username ?? "");
  const [name, setName] = useState(initialData?.name ?? "");
  const [role, setRole] = useState<OutletUserRole>(
    (initialData?.role as OutletUserRole) ?? "cashier",
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isEdit) {
      const payload: OutletKasirFormValues = { name: name.trim(), role };
      if (password) {
        payload.password = password;
        payload.confirm_password = confirmPassword;
      }
      onSubmit(payload);
    } else {
      onSubmit({
        username: username.trim(),
        name: name.trim(),
        role,
        password,
        confirm_password: confirmPassword,
      });
    }
  };

  return (
    <form id={id} onSubmit={handleSubmit} className='space-y-5'>
      <Input
        label='Nama Lengkap'
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder='Contoh: Budi Santoso'
        error={FormState?.errors?.name as string}
      />
      <Input
        label='Username'
        required
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder='Contoh: budisantoso'
        disabled={isEdit}
        error={FormState?.errors?.username as string}
      />
      <Select
        label='Role'
        required
        value={role}
        onChange={(e) =>
          setRole(e.target.value as OutletUserRole)
        }
        options={ROLE_OPTIONS}
        error={FormState?.errors?.role as string}
      />
      <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
        <Input
          type='password'
          label={isEdit ? "Password Baru (opsional)" : "Password"}
          required={!isEdit}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={isEdit ? "Kosongkan jika tidak diganti" : "Min. 6 karakter"}
          error={FormState?.errors?.password as string}
        />
        <Input
          type='password'
          label={isEdit ? "Konfirmasi Password Baru" : "Konfirmasi Password"}
          required={!isEdit}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder={isEdit ? "Ulangi password baru" : "Ulangi password"}
          error={FormState?.errors?.confirm_password as string}
        />
      </div>
    </form>
  );
};

export default OutletKasirForm;
