/* eslint-disable react-hooks/exhaustive-deps */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Drawer } from "@/components/ui";
import { useEnigmaUI } from "@/components";
import useTable from "@/services/table/hooks";
import type { TableConfig } from "@/services/table/const";
import {
  useActivateOutletUserMutation,
  useCreateOutletUserMutation,
  useDeactivateOutletUserMutation,
  useDeleteOutletUserMutation,
  useUpdateOutletUserMutation,
} from "@/services/outlet/api";
import OutletKasirForm, {
  type OutletKasirFormValues,
} from "./OutletKasirForm";
import createOutletKasirTableConfig from "../table/outletKasir.config";
import { useCanManage } from "@/utils/permission";
import { MENU } from "@/utils/permissions";
import { extractErrorMessage } from "@/utils/errors";
import { useFormActions } from "@/services/form/hooks";
import type { OutletDetail } from "@/services/types/outlet";
import type { OutletUserRow } from "@/services/types/outletUser";
import { Plus, Save, Users, X } from "lucide-react";

interface OutletKasirDrawerProps {
  open: boolean;
  outlet: OutletDetail | null;
  onClose: () => void;
}

const OutletKasirDrawer: React.FC<OutletKasirDrawerProps> = ({
  open,
  outlet,
  onClose,
}) => {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      position='right'
      className='!w-[40rem] max-w-[100vw]'
    >
      {outlet ? (
        <OutletKasirContent key={outlet.id} outlet={outlet} onClose={onClose} />
      ) : null}
    </Drawer>
  );
};

const OutletKasirTable: React.FC<{
  outletId: string;
  canManage: boolean;
  refreshToken: number;
  onEdit: (row: OutletUserRow) => void;
  onDelete: (row: OutletUserRow) => void;
  onToggleActive: (row: OutletUserRow) => void;
}> = ({
  outletId,
  canManage,
  refreshToken,
  onEdit,
  onDelete,
  onToggleActive,
}) => {
  const tableConfig = useMemo(
    () =>
      createOutletKasirTableConfig({
        outletId,
        canManage,
        onEdit,
        onDelete,
        onToggleActive,
      }),
    [outletId, canManage, onEdit, onDelete, onToggleActive],
  );

  const Table = useTable(
    `outlet_users_${outletId}`,
    tableConfig as TableConfig<unknown>,
  );

  const didMount = useRef(false);
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    Table.boot();
  }, [refreshToken]);

  return (
    <>
      <Table.Tools />
      <Table.Render
        emptyTitle='Belum Ada Kasir'
        emptyDescription='Belum ada akun kasir untuk outlet ini.'
      />
      <Table.Pagination />
    </>
  );
};

const OutletKasirContent: React.FC<{
  outlet: OutletDetail;
  onClose: () => void;
}> = ({ outlet, onClose }) => {
  const canManage = useCanManage(MENU.franchise);
  const { showToast } = useEnigmaUI();
  const { failureWithTimeout, reset: resetForm } = useFormActions();

  const [view, setView] = useState<"list" | "form">("list");
  const [editing, setEditing] = useState<OutletUserRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OutletUserRow | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const [createUser, createResult] = useCreateOutletUserMutation();
  const [updateUser, updateResult] = useUpdateOutletUserMutation();
  const [deleteUser, deleteResult] = useDeleteOutletUserMutation();
  const [activateUser] = useActivateOutletUserMutation();
  const [deactivateUser] = useDeactivateOutletUserMutation();

  const reloadTable = useCallback(() => {
    setRefreshToken((v) => v + 1);
  }, []);

  const notifyError = useCallback(
    (err: unknown) => {
      showToast({
        message: extractErrorMessage(err),
        type: "error",
        position: "bottom-center",
        duration: 5000,
      });
    },
    [showToast],
  );

  const handleToggleActive = useCallback(
    async (row: OutletUserRow) => {
      try {
        if (row.is_active) {
          await deactivateUser({ outlet_id: outlet.id, id: row.id }).unwrap();
          showToast({
            message: "Kasir berhasil dinonaktifkan",
            type: "success",
            position: "bottom-center",
            duration: 4000,
          });
        } else {
          await activateUser({ outlet_id: outlet.id, id: row.id }).unwrap();
          showToast({
            message: "Kasir berhasil diaktifkan",
            type: "success",
            position: "bottom-center",
            duration: 4000,
          });
        }
        reloadTable();
      } catch (err) {
        notifyError(err);
      }
    },
    [outlet.id, activateUser, deactivateUser, showToast, reloadTable, notifyError],
  );

  const handleOpenEdit = useCallback(
    (row: OutletUserRow) => {
      resetForm();
      setEditing(row);
      setView("form");
    },
    [resetForm],
  );

  const handleDeletePrompt = useCallback((row: OutletUserRow) => {
    setDeleteTarget(row);
  }, []);

  const openCreate = () => {
    resetForm();
    setEditing(null);
    setView("form");
  };

  const backToList = () => {
    resetForm();
    setEditing(null);
    setView("list");
  };

  const handleSubmit = async (data: OutletKasirFormValues) => {
    try {
      if (editing) {
        await updateUser({
          outlet_id: outlet.id,
          id: editing.id,
          name: data.name,
          role: data.role,
          ...(data.password
            ? {
                password: data.password,
                confirm_password: data.confirm_password,
              }
            : {}),
        }).unwrap();
        showToast({
          message: "Kasir berhasil diperbarui",
          type: "success",
          position: "bottom-center",
          duration: 4000,
        });
      } else {
        await createUser({
          outlet_id: outlet.id,
          username: data.username,
          name: data.name,
          role: data.role,
          password: data.password,
          confirm_password: data.confirm_password,
        }).unwrap();
        showToast({
          message: "Kasir berhasil ditambahkan",
          type: "success",
          position: "bottom-center",
          duration: 4000,
        });
      }
      resetForm();
      setEditing(null);
      setView("list");
      reloadTable();
    } catch (err) {
      failureWithTimeout(err);
      const apiErrors = (err as { data?: { errors?: unknown } })?.data?.errors;
      if (!apiErrors) notifyError(err);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser({
        outlet_id: outlet.id,
        id: deleteTarget.id,
      }).unwrap();
      showToast({
        message: "Kasir berhasil dihapus",
        type: "success",
        position: "bottom-center",
        duration: 4000,
      });
      setDeleteTarget(null);
      reloadTable();
    } catch (err) {
      notifyError(err);
    }
  };

  const isSubmitting = createResult.isLoading || updateResult.isLoading;

  return (
    <div className='flex flex-col h-full'>
      <div className='p-5 border-b border-slate-100 flex items-start justify-between gap-4'>
        <div>
          <h3 className='text-lg font-bold text-slate-900 flex items-center gap-2'>
            <Users size={18} className='text-sky-600' />
            {view === "list"
              ? "Kelola Kasir"
              : editing
                ? "Edit Kasir"
                : "Tambah Kasir"}
          </h3>
          <p className='text-xs text-slate-500 mt-1'>
            {outlet.name}
            {view === "list"
              ? " — kelola akun kasir outlet ini."
              : editing
                ? " — perbarui nama atau password kasir."
                : " — daftarkan akun kasir baru."}
          </p>
        </div>
        <div className='flex items-center gap-2 shrink-0'>
          {view === "list" && canManage && (
            <Button variant='primary' size='sm' onClick={openCreate}>
              <Plus className='w-4 h-4 mr-1.5' />
              Tambah Kasir
            </Button>
          )}
          <button
            type='button'
            onClick={onClose}
            aria-label='Tutup'
            className='p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors'
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {view === "list" ? (
        <div className='flex-1 flex flex-col min-h-0'>
          <OutletKasirTable
            outletId={outlet.id}
            canManage={canManage}
            refreshToken={refreshToken}
            onEdit={handleOpenEdit}
            onDelete={handleDeletePrompt}
            onToggleActive={handleToggleActive}
          />
        </div>
      ) : (
        <>
          <div className='flex-1 overflow-y-auto p-5'>
            <OutletKasirForm
              key={editing?.id ?? "create"}
              id='outlet-kasir-form'
              mode={editing ? "edit" : "create"}
              initialData={editing}
              onSubmit={handleSubmit}
            />
          </div>
          <div className='p-5 border-t border-slate-100 flex justify-end gap-2'>
            <Button
              variant='secondary'
              onClick={backToList}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type='submit'
              form='outlet-kasir-form'
              variant='success'
              isLoading={isSubmitting}
            >
              <Save className='w-4 h-4 mr-2' />
              Simpan
            </Button>
          </div>
        </>
      )}

      {deleteTarget && (
        <div className='absolute inset-0 z-20 flex items-center justify-center bg-black/40 p-4'>
          <div className='w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl'>
            <h4 className='text-lg font-bold text-slate-900'>Hapus Kasir</h4>
            <p className='mt-2 text-sm text-slate-600 leading-5'>
              Apakah Anda yakin ingin menghapus kasir{" "}
              <strong>{deleteTarget.name}</strong>?
            </p>
            <div className='mt-5 flex gap-2'>
              <Button
                className='flex-1 rounded-xl'
                variant='error'
                onClick={handleDeleteConfirm}
                isLoading={deleteResult.isLoading}
              >
                Hapus
              </Button>
              <Button
                className='flex-1 rounded-xl'
                styleType='outline'
                variant='secondary'
                onClick={() => setDeleteTarget(null)}
                disabled={deleteResult.isLoading}
              >
                Batal
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OutletKasirDrawer;
