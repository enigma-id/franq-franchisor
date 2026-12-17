/* eslint-disable react-hooks/immutability */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Page } from "@/components/app/layout";
import { Button } from "@/components/ui";
import useTable from "@/services/table/hooks";
import createTableConfig from "./table/category.config";
import type { TableConfig } from "@/services/table/const";
import { useAppSelector } from "@/hooks";
import { Checkbox, Input, Loading, Modal, useEnigmaUI } from "@/components";
import { usePOSCategory } from "@/services/pos/hooks";

const POSCategoryListPage: React.FC = () => {
  const FormState = useAppSelector((s) => s.form);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { openModal, closeModal, showToast } = useEnigmaUI();
  const canManage = true;

  // Mode scoped per brand: dipanggil dari tab Franchise (?franchisor_id=&back=).
  // Tanpa param → perilaku lama (scope session user).
  const franchisorId = searchParams.get("franchisor_id") ?? undefined;
  const back = searchParams.get("back") ?? "/setting/pos/category";

  const {
    create,
    createResult,
    update,
    updateResult,
    remove,
    removeResult,
    activate,
    activateResult,
    deactivate,
    deactivateResult,
  } = usePOSCategory();

  const { isLoading: isCreating, isSuccess: isCreateSuccess } = createResult;
  const { isLoading: isUpdating, isSuccess: isUpdateSuccess } = updateResult;
  const { isLoading: isDeleting, isSuccess: isDeleteSuccess } = removeResult;
  const { isSuccess: isActivateSuccess } = activateResult;
  const { isSuccess: isDeactivateSuccess } = deactivateResult;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    printer_ip: "",
    point_percentage: "" as string | number,
    is_non_bagi_hasil: false,
  });

  const handleToggleActive = (v: any) => {
    if (v.is_active) {
      deactivate({ id: v.id as string });
    } else {
      activate({ id: v.id as string });
    }
  };

  const tableConfig = useMemo(
    () =>
      createTableConfig({
        onClick: (row: any) => {
          setEditingItem(row);
          setFormData({
            name: row?.name ?? "",
            printer_ip: row?.printer_ip ?? "",
            point_percentage: row?.point_percentage ?? "",
            is_non_bagi_hasil: !!row?.is_non_bagi_hasil,
          });
          setModalOpen(true);
        },
        onRemove: (row: any) => {
          openDelete(row);
        },
        onToggleActive: (row: any) => handleToggleActive(row),
        filter: franchisorId ? { franchisor_id: franchisorId } : undefined,
        canManage,
      }),
    [canManage, franchisorId],
  );

  const Table = useTable(
    "pos-category-list",
    tableConfig as TableConfig<unknown>,
  );

  useEffect(() => {
    if (isCreateSuccess) {
      showToast({
        message: "Kategori POS berhasil dibuat",
        type: "success",
        position: "bottom-center",
        duration: 4000,
      });
      handleCloseModal();
      createResult.reset?.();
      Table.boot();
    }
  }, [isCreateSuccess, createResult, Table]);

  useEffect(() => {
    if (isUpdateSuccess) {
      showToast({
        message: "Kategori POS berhasil diperbarui",
        type: "success",
        position: "bottom-center",
        duration: 4000,
      });
      handleCloseModal();
      updateResult.reset?.();
      Table.boot();
    }
  }, [isUpdateSuccess, Table, updateResult]);

  useEffect(() => {
    if (isDeleteSuccess) {
      closeModal("delete-category");
      showToast({
        message: "Kategori POS berhasil dihapus",
        type: "success",
        position: "bottom-center",
        duration: 4000,
      });
      removeResult.reset?.();
      Table.boot();
    }
  }, [isDeleteSuccess, Table, removeResult]);

  useEffect(() => {
    if (isActivateSuccess) {
      showToast({
        message: "Kategori POS berhasil diaktifkan",
        type: "success",
        position: "bottom-center",
        duration: 4000,
      });
      Table.boot();
      activateResult.reset?.();
    }
  }, [isActivateSuccess, Table, activateResult]);

  useEffect(() => {
    if (isDeactivateSuccess) {
      showToast({
        message: "Kategori POS berhasil dinonaktifkan",
        type: "success",
        position: "bottom-center",
        duration: 4000,
      });
      Table.boot();
      deactivateResult.reset?.();
    }
  }, [isDeactivateSuccess, Table, deactivateResult]);

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingItem(null);
    setFormData({ name: "", printer_ip: "", point_percentage: "", is_non_bagi_hasil: false });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: formData.name,
      printer_ip: formData.printer_ip,
      point_percentage: Number(formData.point_percentage || 0),
      is_non_bagi_hasil: formData.is_non_bagi_hasil,
      ...(franchisorId ? { franchisor_id: franchisorId } : {}),
    };

    if (editingItem) {
      update({ id: editingItem.id, payload });
    } else {
      create(payload);
    }
  };

  const openDelete = (row: any) => {
    openModal({
      id: "delete-category",
      content: (
        <Modal.Wrapper
          open
          onClose={() => closeModal("delete-category")}
          closeOnOutsideClick={false}
        >
          <Modal.Header>
            <div className='font-bold text-lg text-slate-900 leading-7'>
              Hapus Kategori POS
            </div>
          </Modal.Header>
          <Modal.Body className='text-sm font-normal text-slate-600 leading-5'>
            <p>
              Apakah Anda yakin ingin menghapus kategori POS{" "}
              <strong>{row?.name}</strong>?
            </p>
          </Modal.Body>
          <Modal.Footer className='flex gap-2'>
            {canManage && (
              <Button
                className='flex-1 rounded-xl'
                variant='error'
                onClick={() => handleDelete(row)}
                isLoading={isDeleting}
              >
                Hapus
              </Button>
            )}
            <Button
              className='flex-1 rounded-xl'
              styleType='outline'
              variant='secondary'
              onClick={() => closeModal("delete-category")}
              disabled={isDeleting}
            >
              Batal
            </Button>
          </Modal.Footer>
        </Modal.Wrapper>
      ),
    });
  };

  const handleDelete = (row: any) => {
    if (row?.id) {
      remove({ id: row.id });
    }
  };

  return (
    <Page className='h-full flex flex-col min-h-0 bg-slate-50'>
      <Page.Header
        category="Settings"
        title='Kategori POS'
        subtitle={
          franchisorId
            ? "Kelola kategori menu POS untuk brand ini."
            : "Kelola kategori menu untuk pengaturan POS."
        }
        backTo={franchisorId ? () => navigate(back) : undefined}
        action={
          canManage && (
            <Button
              variant='primary'
              shape='wide'
              size='md'
              onClick={() => setModalOpen(true)}
            >
              <Plus size={18} />
              Tambah Kategori
            </Button>
          )
        }
      />

      <Page.Body className='flex-1 flex flex-col min-h-0'>
        <Table.Tools />

        <Table.Render
          emptyTitle='Belum Ada Kategori'
          emptyDescription='Daftar kategori POS yang Anda buat akan muncul di sini.'
        />

        <Table.Pagination />
      </Page.Body>

      <Modal.Wrapper open={modalOpen} onClose={handleCloseModal}>
        <Modal.Header>
          <div className='flex flex-col text-left'>
            <span className='text-lg font-bold text-slate-900'>
              {editingItem ? "Ubah Kategori" : "Tambah Kategori"}
            </span>
            <span className='text-xs text-slate-500 font-medium mt-0.5'>
              {editingItem
                ? "Ubah detail kategori menu POS."
                : "Buat kategori menu POS baru."}
            </span>
          </div>
        </Modal.Header>

        <Modal.Body className='pt-4 pb-2 text-left'>
          <form onSubmit={handleSubmit} className='space-y-4'>
            <Input
              label='Nama Kategori'
              required
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder='Contoh: Makanan, Minuman'
              variant='primary'
              error={FormState?.errors?.name as string}
            />
            <Input
              label='Point Belanja'
              type='number'
              min={0}
              max={100}
              suffix='%'
              value={formData.point_percentage}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  point_percentage: e.target.value,
                }))
              }
              placeholder='Contoh: 1'
              hint='Rate point belanja kategori ini (0–100). 0 = tidak dapat point.'
              variant='primary'
              error={FormState?.errors?.point_percentage as string}
            />
            <Input
              label='IP Printer'
              value={formData.printer_ip}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, printer_ip: e.target.value }))
              }
              placeholder='Contoh: 192.168.1.10'
              variant='primary'
              error={FormState?.errors?.printer_ip as string}
            />
            <Checkbox
              label='Non Bagi Hasil'
              checked={formData.is_non_bagi_hasil}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  is_non_bagi_hasil: e.target.checked,
                }))
              }
              variant='primary'
            />
          </form>
        </Modal.Body>

        <Modal.Footer className='flex justify-end gap-2 pt-4'>
          <Button
            onClick={handleCloseModal}
            variant='secondary'
            styleType='outline'
            disabled={isCreating || isUpdating}
          >
            Batal
          </Button>
          {canManage && (
            <Button
              onClick={handleSubmit}
              disabled={isCreating || isUpdating}
              variant='success'
            >
              {isCreating || isUpdating ? (
                <Loading size='sm' variant='spinner' />
              ) : (
                <>
                  <Plus className='w-4 h-4 mr-2' />
                  {editingItem ? "Simpan Perubahan" : "Simpan Kategori"}
                </>
              )}
            </Button>
          )}
        </Modal.Footer>
      </Modal.Wrapper>
    </Page>
  );
};

export default POSCategoryListPage;
