/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Page } from "@/components/app/layout";
import useTable from "@/services/table/hooks";
import createTableConfig from "./table/menu.config";
import type { TableConfig } from "@/services/table/const";
import { useProduct } from "@/services/product/hooks";
import type { POSMenuDetail } from "@/services/types";
import { Button, Modal, useEnigmaUI } from "@/components";
import { Plus } from "lucide-react";
import { useCanManage } from "@/utils/permission";
import { MENU } from "@/utils/permissions";

const POSMenuListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { openModal, closeModal, showToast } = useEnigmaUI();
  const canManage = useCanManage(MENU.posMenu);
  const {
    remove,
    removeResult,
    activate,
    activateResult,
    deactivate,
    deactivateResult,
  } = useProduct();
  const { isSuccess: isActivateSuccess } = activateResult;
  const { isSuccess: isDeactivateSuccess } = deactivateResult;

  // Mode scoped per brand: dipanggil dari tab Franchise (?franchisor_id=&back=).
  // Tanpa param → perilaku lama (scope session user, kembali ke halaman ini).
  const franchisorId = searchParams.get("franchisor_id") ?? undefined;
  const back = searchParams.get("back") ?? "/setting/pos/menu";
  const ctxQuery = franchisorId
    ? `?franchisor_id=${encodeURIComponent(franchisorId)}&back=${encodeURIComponent(back)}`
    : "";

  const tableConfig = useMemo(
    () =>
      createTableConfig({
        onClick: (row) => navigate(`/setting/pos/menu/${row.id}`),
        onEdit: (row) =>
          navigate(`/setting/pos/menu/update/${row.id}${ctxQuery}`),
        onRemove: (v) => {
          openDelete(v);
        },
        onToggleActive: (row) => handleToggleActive(row),
        filter: franchisorId ? { franchisor_id: franchisorId } : undefined,
        canManage,
      }),
    [navigate, activate, deactivate, canManage, franchisorId, ctxQuery],
  );

  const handleToggleActive = (v: any) => {
    if (v.is_active) {
      deactivate({ id: v.id as string });
    } else {
      activate({ id: v.id as string });
    }
  };

  const Table = useTable("pos-menu-list", tableConfig as TableConfig);

  const openDelete = (v: POSMenuDetail) => {
    openModal({
      id: "delete-item",
      content: (
        <Modal.Wrapper
          open
          onClose={() => closeModal("delete-item")}
          closeOnOutsideClick={false}
        >
          <Modal.Header>
            <div className="font-bold! leading-7">Delete Item</div>
          </Modal.Header>
          <Modal.Body className="text-sm font-normal leading-5">
            <p>Are you sure?</p>
          </Modal.Body>
          <Modal.Footer>
            {canManage && (
              <Button
                className="flex-1 rounded-xl"
                variant="error"
                onClick={() => handleDelete(v)}
                isLoading={removeResult?.isLoading}
              >
                Confirm
              </Button>
            )}
            <Button
              className="flex-1 rounded-xl"
              styleType="outline"
              variant="secondary"
              onClick={() => closeModal("delete-item")}
              disabled={removeResult?.isLoading}
            >
              Cancel
            </Button>
          </Modal.Footer>
        </Modal.Wrapper>
      ),
    });
  };

  const handleDelete = (v: POSMenuDetail) => {
    if (v) {
      remove({ id: v?.id });
    }
  };

  useEffect(() => {
    if (removeResult?.isSuccess) {
      closeModal("delete-item");
      Table.boot();
    }
  }, [removeResult]);

  useEffect(() => {
    if (isActivateSuccess) {
      showToast({
        message: "POS Channel berhasil diaktifkan",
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
        message: "POS Channel berhasil dinonaktifkan",
        type: "success",
        position: "bottom-center",
        duration: 4000,
      });
      Table.boot();
      deactivateResult.reset?.();
    }
  }, [isDeactivateSuccess, Table, deactivateResult]);

  return (
    <Page className="h-full flex flex-col min-h-0 bg-slate-50">
      <Page.Header
        category="Settings"
        title="POS Menu"
        subtitle="Kelola daftar menu makanan dan minuman untuk POS."
        action={
          canManage && (
            <Button
              variant="primary"
              onClick={() => navigate(`/setting/pos/menu/create${ctxQuery}`)}
            >
              <Plus size={18} />
              Tambah Menu
            </Button>
          )
        }
      />

      <Page.Body className="flex-1 flex flex-col min-h-0">
        <Table.Tools />

        <Table.Render
          emptyTitle="Belum Ada Menu"
          emptyDescription="Daftar menu POS yang Anda buat akan muncul di sini."
        />

        <Table.Pagination />
      </Page.Body>
    </Page>
  );
};

export default POSMenuListPage;
