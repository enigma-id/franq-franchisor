/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
import { useParams, useNavigate } from "react-router-dom";
import React, { useEffect, useState } from "react";
import { Page } from "@/components/app/layout";
import {
  Loading,
  Button,
  Badge,
  Modal,
  Dropdown,
  Input,
} from "@/components/ui";
import { useSalesOrder } from "@/services/sales/hooks";
import { useEnigmaUI } from "@/components";
import {
  formatDate,
  formatDateTime,
  formatCurrency,
  getStatusVariant,
} from "@/utils";
import type {
  SalesOrderDetail,
  SalesOrderItemDetail,
} from "@/services/types/sales";
import { useSalesOrderGuards } from "@/hooks";
import { useCanManage, useIsSuperuser } from "@/utils/permission";
import { MENU } from "@/utils/permissions";
import {
  ArrowLeft,
  Store,
  Hash,
  AlertCircle,
  ListOrdered,
  CornerDownRight,
  Edit,
  Send,
  Printer,
  MoreVertical,
  Wheat,
  CheckCircle2,
  BadgeCheck,
  Trash2,
} from "lucide-react";
import { usePrintWindow } from "@/utils/usePrintWindow";
import Plan from "@/components/app/print/production-label";
import ProductionPlanThermalPrint from "@/components/app/print/production-plan";

export default function CentralKitchenDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useEnigmaUI();

  const {
    show,
    showResult,
    publish,
    publishResult,
    fulfill,
    fulfillResult,
    complete,
    completeResult,
    remove,
    removeResult,
  } = useSalesOrder();
  const order = showResult?.data?.data as SalesOrderDetail | undefined;
  // API returns items as "items", not "sales_order_items"
  const orderItems = (order as any)?.items ?? order?.items ?? [];
  const isLoading = showResult?.isLoading || showResult?.isFetching;

  const [confirmModal, setConfirmModal] = useState<{
    type: "complete" | "delete";
    title: string;
    message: string;
    onConfirm: (v?: any) => void;
    variant: "primary" | "error";
  } | null>(null);

  /** Item yang sedang di-proses "Selesai Produksi" beserta qty input-nya. */
  const [fulfillItem, setFulfillItem] = useState<SalesOrderItemDetail | null>(
    null,
  );
  const [fulfillQty, setFulfillQty] = useState<string>("");

  /** Sisa qty yang belum fulfilled pada sebuah item. */
  const remainingQty = (item: SalesOrderItemDetail | null) => {
    if (!item) return 0;
    return (item.quantity_ordered || 0) - (item.quantity_fulfilled || 0);
  };

  const guards = useSalesOrderGuards(order);
  const canManage = useCanManage(MENU.salesOrder);
  const isSuperuser = useIsSuperuser();
  const { open: openPrint } = usePrintWindow({
    title: "Print Preview",
    autoClose: true,
  });

  // Adapter: petakan order item → bentuk yang dibaca komponen label produksi.
  // Komponen print tidak diubah; data order disesuaikan (item/code/tanggal/qty).
  const toLabelItem = (item: any) => {
    const baseItem = item?.item || item?.catalog?.item || {};
    return {
      ...item,
      item: {
        name:
          baseItem?.alias_name || baseItem?.name || item?.catalog?.name || "-",
        code: baseItem?.code || item?.catalog?.code || "",
        weight: baseItem?.weight || item?.catalog?.weight || 0,
      },
      unit_price: item?.unit_nett ?? item?.catalog?.unit_price ?? 0,
    };
  };

  const handleOpenPrintOrder = () => {
    openPrint(
      <ProductionPlanThermalPrint
        data={
          {
            ...order,
            production_date: order?.shipping_date || order?.created_at,
          } as any
        }
      />,
    );
  };

  const handleOpenPrintItem = (item: any, label: "roti" | "batch") => {
    const repeatCount = item?.quantity_ordered > 0 ? item.quantity_ordered : 1;
    const planData = {
      ...order,
      production_date: order?.shipping_date || order?.created_at,
    };
    openPrint(
      <Plan
        data={toLabelItem(item)}
        plan={planData as any}
        label={label}
        repeatCount={repeatCount}
      />,
    );
  };

  useEffect(() => {
    if (id) show({ id });
  }, [id, show]);

  useEffect(() => {
    if (publishResult.isSuccess) {
      showToast({
        message: "Order berhasil diterbitkan",
        type: "success",
        position: "bottom-center",
      });
      setConfirmModal(null);
      if (id) show({ id });
      publishResult.reset?.();
    }
  }, [publishResult.isSuccess, id, show, publishResult, showToast]);

  useEffect(() => {
    if (fulfillResult.isSuccess) {
      showToast({
        message: "Produksi berhasil diselesaikan",
        type: "success",
        position: "bottom-center",
      });
      setFulfillItem(null);
      setFulfillQty("");
      if (id) show({ id });
      fulfillResult.reset?.();
    }
  }, [fulfillResult.isSuccess, id, show, fulfillResult, showToast]);

  useEffect(() => {
    if (completeResult.isSuccess) {
      showToast({
        message: "Dokumen berhasil diselesaikan",
        type: "success",
        position: "bottom-center",
      });
      setConfirmModal(null);
      if (id) show({ id });
      completeResult.reset?.();
    }
  }, [completeResult.isSuccess, id, show, completeResult, showToast]);

  useEffect(() => {
    if (removeResult.isSuccess) {
      showToast({
        message: "Order berhasil dihapus",
        type: "success",
        position: "bottom-center",
      });
      setConfirmModal(null);
      removeResult.reset?.();
      navigate("/central-kitchen");
    }
  }, [removeResult.isSuccess, navigate, removeResult, showToast]);

  const handlePublish = async () => {
    if (id) {
      await publish({ id });
      show({ id });
    }
  };

  const openFulfillModal = (item: SalesOrderItemDetail) => {
    setFulfillItem(item);
    setFulfillQty(String(remainingQty(item)));
  };

  const handleConfirmFulfill = async () => {
    if (!fulfillItem) return;

    await fulfill({
      id: fulfillItem.id,
      payload: { quantity_fulfilled: Number(fulfillQty) },
    });
  };

  /** Selesaikan dokumen central kitchen (PUT /sales/order/:id/complete). */
  const handleCompleteDocument = () => {
    setConfirmModal({
      type: "complete",
      title: "Selesaikan Dokumen",
      message:
        "Yakin ingin menyelesaikan dokumen central kitchen ini? Status dokumen akan menjadi completed.",
      variant: "primary",
      onConfirm: () => {
        if (id) complete({ id });
      },
    });
  };

  const handleDelete = () => {
    setConfirmModal({
      type: "delete",
      title: "Hapus Order",
      message:
        "Apakah Anda yakin ingin menghapus Order ini? Tindakan ini tidak dapat dibatalkan.",
      variant: "error",
      onConfirm: () => {
        if (id) remove({ id });
      },
    });
  };

  if (isLoading) {
    return (
      <Page className='h-full flex flex-col min-h-0 bg-slate-50'>
        <Page.Body>
          <div className='flex-1 flex items-center justify-center min-h-64'>
            <Loading size='lg' variant='spinner' />
          </div>
        </Page.Body>
      </Page>
    );
  }

  if (!order) {
    return (
      <Page className='h-full flex flex-col min-h-0 bg-slate-50'>
        <Page.Body>
          <div className='flex-1 flex items-center justify-center min-h-64'>
            <div className='text-center'>
              <AlertCircle className='w-16 h-16 text-slate-300 mx-auto mb-4' />
              <p className='text-lg font-medium text-slate-600 mb-2'>
                Order tidak ditemukan
              </p>
              <Button
                variant='primary'
                onClick={() => navigate("/central-kitchen")}
              >
                <ArrowLeft className='w-4 h-4 mr-2' />
                Kembali
              </Button>
            </div>
          </div>
        </Page.Body>
      </Page>
    );
  }

  return (
    <Page className='h-full flex flex-col min-h-0 bg-slate-50'>
      <Page.Header
        category='Central Kitchen'
        title='Detail Order'
        backTo={() => navigate(-1)}
        action={
          <div className='flex gap-2'>
            <Button onClick={handleOpenPrintOrder} title='Print Order'>
              <Printer className='w-4 h-4' />
            </Button>
            {canManage && (
              <>
                {isSuperuser && guards.canEdit && (
                  <Button
                    variant='info'
                    onClick={() =>
                      navigate(`/central-kitchen/update/${order?.id}`)
                    }
                    title='Edit'
                  >
                    <Edit className='w-4 h-4' />
                  </Button>
                )}
                {guards.canPublish && (
                  <Button
                    variant='primary'
                    onClick={handlePublish}
                    isLoading={publishResult.isLoading}
                    title='Mulai Produksi'
                  >
                    Mulai Produksi
                    <Send className='w-4 h-4' />
                  </Button>
                )}
                {guards.canComplete && (
                  <Button
                    variant='primary'
                    onClick={handleCompleteDocument}
                    isLoading={completeResult.isLoading}
                    title='Selesaikan Dokumen'
                  >
                    Selesaikan Dokumen
                    <BadgeCheck className='w-4 h-4' />
                  </Button>
                )}
                {guards.canDelete && (
                  <Button
                    variant='error'
                    onClick={handleDelete}
                    isLoading={removeResult.isLoading}
                    title='Hapus'
                  >
                    <Trash2 className='w-4 h-4' />
                  </Button>
                )}
              </>
            )}
          </div>
        }
      />
      <Page.Body>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
          {/* Order Info */}
          <div className='card-info card-animate p-6'>
            <div className='card-section-header'>
              <div className='card-section-icon'>
                <Hash size={18} />
              </div>
              <h2 className='card-section-title'>Informasi Pesanan</h2>
            </div>
            <dl className='space-y-1'>
              <div className='info-row'>
                <dt className='info-label'>Kode</dt>
                <dd className='info-value'>{order.code}</dd>
              </div>
              <div className='info-row'>
                <dt className='info-label'>Tanggal Order</dt>
                <dd className='info-value'>
                  {formatDateTime(order.created_at)}
                </dd>
              </div>
              <div className='info-row'>
                <dt className='info-label'>Tanggal Produksi</dt>
                <dd className='info-value'>
                  {formatDate(order.shipping_date)}
                </dd>
              </div>
              <div className='info-row'>
                <dt className='info-label'>Document Status</dt>
                <dd className='info-value'>
                  <Badge
                    variant={getStatusVariant(order.document_status)}
                    size='xs'
                    className='px-2.5 font-semibold text-[10px] tracking-wider'
                  >
                    {order.document_status?.toLowerCase()}
                  </Badge>
                </dd>
              </div>
              <div className='info-row'>
                <dt className='info-label'>Produksi Status</dt>
                <dd className='info-value'>
                  <Badge
                    variant={getStatusVariant(order.fulfillment_status)}
                    size='xs'
                    className='px-2.5 font-semibold text-[10px] tracking-wider'
                  >
                    {order.fulfillment_status?.toLowerCase()}
                  </Badge>
                </dd>
              </div>
            </dl>

            {order.void_note && (
              <div className='mt-4 p-3 bg-red-50 rounded-lg border border-red-100'>
                <p className='text-xs font-medium text-red-600'>
                  Void Note: {order.void_note}
                </p>
              </div>
            )}
          </div>

          {/* Outlet Info */}
          <div className='card-info card-animate p-6'>
            <div className='card-section-header'>
              <div className='card-section-icon'>
                <Store size={18} />
              </div>
              <h2 className='card-section-title'>Informasi Outlet</h2>
            </div>
            <dl className='space-y-1'>
              <div className='info-row'>
                <dt className='info-label'>Nama Outlet</dt>
                <dd className='info-value'>
                  <span className='block'>
                    {`${order?.franchisor?.name ? order.franchisor.name + " - " : ""}${order?.outlet?.name ?? ""}`}
                  </span>
                </dd>
              </div>
              <div className='info-row'>
                <dt className='info-label'>Gudang Tujuan</dt>
                <dd className='info-value'>
                  {(order as any)?.destination_warehouse?.name ||
                    (order as any)?.destination_warehouse_name ||
                    "-"}
                </dd>
              </div>
              <div className='info-row'>
                <dt className='info-label'>Dibuat Oleh</dt>
                <dd className='info-value'>{order.created_by}</dd>
              </div>
              <div className='info-row'>
                <dt className='info-label'>Total Charges</dt>
                <dd className='info-value font-semibold text-primary'>
                  {formatCurrency(order.total_charges || 0)}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Order Items Table */}
        <div
          className='card-table card-animate mt-6'
          style={{ overflow: "visible", zIndex: 10 }}
        >
          <div className='table-header p-6!'>
            <div className='table-header-icon'>
              <ListOrdered size={16} />
            </div>
            <h2 className='table-header-title'>
              Order Items ({orderItems?.length || 0})
            </h2>
          </div>
          <div style={{ overflow: "visible" }}>
            <table
              className='table-hover table-vcenter datatable table'
              width='100%'
            >
              <thead>
                <tr>
                  <th className='px-4 py-4 text-left text-[11px] font-bold tracking-wider text-[#8B95A5] uppercase select-none'>
                    #
                  </th>
                  <th className='px-4 py-4 text-left text-[11px] font-bold tracking-wider text-[#8B95A5] uppercase select-none'>
                    Produk
                  </th>
                  <th className='px-4 py-4 text-right text-[11px] font-bold tracking-wider text-[#8B95A5] uppercase select-none'>
                    Qty
                  </th>
                  <th className='px-4 py-4 text-right text-[11px] font-bold tracking-wider text-[#8B95A5] uppercase select-none'>
                    Qty Fulfil
                  </th>
                  <th className='px-4 py-4 text-right text-[11px] font-bold tracking-wider text-[#8B95A5] uppercase select-none'>
                    Harga
                  </th>
                  <th className='px-4 py-4 text-right text-[11px] font-bold tracking-wider text-[#8B95A5] uppercase select-none'>
                    Total
                  </th>
                  <th className='px-4 py-4 text-right text-[11px] font-bold tracking-wider text-[#8B95A5] uppercase select-none'></th>
                </tr>
              </thead>
              <tbody>
                {orderItems?.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className='px-4 py-12 text-center text-base-content/50'
                    >
                      Tidak ada data
                    </td>
                  </tr>
                ) : (
                  orderItems?.map((item: any, idx: number) => (
                    <React.Fragment key={item.id || idx}>
                      {/* Main item row */}
                      <tr className='hover:bg-gray-50/50 border-b border-gray-100 last:border-0 transition-colors'>
                        <td className='px-4 py-3 align-middle text-[13px] font-medium text-gray-700'>
                          {idx + 1}
                        </td>
                        <td className='px-4 py-3 align-middle text-[13px] font-medium text-gray-700'>
                          <div className='flex flex-col'>
                            <span>
                              {item.catalog?.name || item.item?.name || "-"}
                            </span>
                            <span className='text-[11px] text-slate-400'>
                              {(item.catalog?.code || item.item?.code || "") &&
                                `${item.catalog?.code || item.item?.code}`}
                            </span>
                          </div>
                        </td>
                        <td className='px-4 py-3 align-middle text-[13px] font-medium text-gray-700 text-right whitespace-nowrap'>
                          {item.catalog?.is_bundle ? (
                            <Badge
                              variant='info'
                              size='xs'
                              className='px-2 font-semibold text-[10px]'
                            >
                              Bundle
                            </Badge>
                          ) : (
                            <>
                              {item.quantity_ordered}{" "}
                              <span className='text-[12px] text-slate-400'>
                                {item.fraction?.name ||
                                  item.item?.default_fraction ||
                                  "PCS"}
                              </span>
                            </>
                          )}
                        </td>
                        <td className='px-4 py-3 align-middle text-[13px] font-medium text-gray-700 text-right whitespace-nowrap'>
                          {item.quantity_fulfilled > 0 ? (
                            <>
                              {item.quantity_fulfilled}{" "}
                              <span className='text-[12px] text-slate-400'>
                                {item.fraction?.name ||
                                  item.item?.default_fraction ||
                                  "PCS"}
                              </span>
                            </>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className='px-4 py-3 align-middle text-[13px] font-medium text-gray-700 text-right whitespace-nowrap'>
                          {formatCurrency(item.unit_nett || 0)}
                        </td>
                        <td className='px-4 py-3 align-middle text-[13px] font-medium text-gray-700 text-right whitespace-nowrap'>
                          {formatCurrency(
                            (item.unit_nett || 0) *
                              (item.quantity_ordered || 0),
                          )}
                        </td>
                        <td className='px-4 py-3 align-middle text-right'>
                          <Dropdown
                            trigger={
                              <button className='p-2 rounded-lg hover:bg-slate-100 transition-colors'>
                                <MoreVertical className='w-5 h-5 text-slate-600' />
                              </button>
                            }
                            position='end'
                            contentClassName='dropdown-content z-[100] menu p-2 shadow-2xl bg-white rounded-2xl !w-56 border border-slate-100 mt-2 text-left'
                          >
                            {canManage &&
                              order?.document_status === "published" &&
                              remainingQty(item) > 0 && (
                                <Dropdown.Item
                                  onSelect={() => openFulfillModal(item)}
                                  className='hover:bg-emerald-50 hover:text-emerald-600'
                                >
                                  <button className='flex items-center py-1 gap-3 rounded-xl text-slate-700 w-full text-left'>
                                    <div className='w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600'>
                                      <CheckCircle2 className='w-4 h-4' />
                                    </div>
                                    <div className='flex flex-col items-start leading-tight'>
                                      <span className='font-bold text-[13px]'>
                                        Selesai Produksi
                                      </span>
                                      <span className='text-[11px] text-slate-400'>
                                        Masukkan qty produksi
                                      </span>
                                    </div>
                                  </button>
                                </Dropdown.Item>
                              )}
                            <Dropdown.Item
                              onSelect={() => handleOpenPrintItem(item, "roti")}
                              className='hover:bg-amber-50 hover:text-amber-600'
                            >
                              <button className='flex items-center py-1 gap-3 rounded-xl text-slate-700 w-full text-left'>
                                <div className='w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600'>
                                  <Wheat className='w-4 h-4' />
                                </div>
                                <div className='flex flex-col items-start leading-tight'>
                                  <span className='font-bold text-[13px]'>
                                    Label Roti
                                  </span>
                                  <span className='text-[11px] text-slate-400'>
                                    80x50mm
                                  </span>
                                </div>
                              </button>
                            </Dropdown.Item>
                            <Dropdown.Item
                              onSelect={() =>
                                handleOpenPrintItem(item, "batch")
                              }
                              className='hover:bg-indigo-50 hover:text-indigo-600'
                            >
                              <button className='flex items-center py-1 gap-3 rounded-xl text-slate-700 w-full text-left'>
                                <div className='w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600'>
                                  <Printer className='w-4 h-4' />
                                </div>
                                <div className='flex flex-col items-start leading-tight'>
                                  <span className='font-bold text-[13px]'>
                                    Label Batch
                                  </span>
                                  <span className='text-[11px] text-slate-400'>
                                    33x15mm
                                  </span>
                                </div>
                              </button>
                            </Dropdown.Item>
                          </Dropdown>
                        </td>
                      </tr>
                      {/* Bundle sub-items */}
                      {item.catalog?.is_bundle &&
                        item.bundles?.map((bundle: any, bIdx: number) => (
                          <tr
                            key={bundle.id || `bundle-${bIdx}`}
                            className='bg-slate-50/30 border-b border-gray-50 last:border-0'
                          >
                            <td className='px-4 py-2 align-middle' />
                            <td className='px-4 py-2 align-middle text-[12px] text-gray-500'>
                              <div className='flex items-center gap-1.5 pl-2'>
                                <CornerDownRight className='w-3.5 h-3.5 text-gray-400 shrink-0' />
                                <span>
                                  {bundle.item?.alias_name ||
                                    bundle.item?.name ||
                                    "-"}
                                </span>
                              </div>
                            </td>
                            <td className='px-4 py-2 align-middle text-[12px] text-gray-500 text-right whitespace-nowrap'>
                              {bundle.quantity_ordered}{" "}
                              <span className='text-slate-400'>
                                {bundle.fraction?.name ||
                                  bundle.item?.default_fraction ||
                                  "PCS"}
                              </span>
                            </td>
                            <td className='px-4 py-2 align-middle text-[12px] text-gray-500 text-right'>
                              {bundle.quantity_fulfilled}
                            </td>
                            <td className='px-4 py-2 align-middle text-[12px] text-gray-400 text-right'>
                              -
                            </td>
                            <td className='px-4 py-2 align-middle text-[12px] text-gray-400 text-right'>
                              -
                            </td>
                            <td className='px-4 py-2' />
                          </tr>
                        ))}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {/* Note (left) + Nominal Summary (right) */}
          <div className='flex flex-col md:flex-row gap-6 p-5 border-t border-slate-100'>
            <div className='flex-1'>
              <span className='text-xs font-bold text-slate-500 uppercase tracking-wider'>
                Catatan
              </span>
              <p className='mt-1 text-sm text-slate-700 whitespace-pre-wrap'>
                {order.note || "-"}
              </p>
            </div>
          </div>
        </div>
      </Page.Body>

      <Modal.Wrapper
        open={!!confirmModal}
        onClose={() => setConfirmModal(null)}
      >
        <Modal.Header>{confirmModal?.title}</Modal.Header>
        <Modal.Body>{confirmModal?.message}</Modal.Body>
        <Modal.Footer>
          <Button onClick={() => setConfirmModal(null)} variant='default'>
            Batal
          </Button>
          <Button
            onClick={() => {
              if (confirmModal) {
                confirmModal.onConfirm();
              }
            }}
            variant={confirmModal?.variant === "error" ? "error" : "primary"}
            isLoading={completeResult.isLoading || removeResult.isLoading}
          >
            Konfirmasi
          </Button>
        </Modal.Footer>
      </Modal.Wrapper>

      {/* Modal Selesai Produksi — input qty per item */}
      <Modal.Wrapper
        open={!!fulfillItem}
        onClose={() => setFulfillItem(null)}
        closeOnOutsideClick={false}
      >
        <Modal.Header>
          <div className='font-bold leading-7'>Selesai Produksi</div>
        </Modal.Header>
        <Modal.Body className='text-sm font-normal leading-5 space-y-4'>
          <p>
            Masukkan jumlah produksi untuk{" "}
            <strong>
              {fulfillItem?.catalog?.name || fulfillItem?.item?.name || "-"}
            </strong>
            . Sisa qty: {remainingQty(fulfillItem)}.
          </p>
          <Input
            type='number'
            label='Quantity Produksi'
            value={fulfillQty}
            min={1}
            placeholder='0'
            onChange={(e) => setFulfillQty(e.target.value)}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button
            className='flex-1 rounded-xl'
            variant='default'
            onClick={() => setFulfillItem(null)}
          >
            Batal
          </Button>
          <Button
            className='flex-1 rounded-xl'
            variant='primary'
            onClick={handleConfirmFulfill}
            isLoading={fulfillResult.isLoading}
          >
            Konfirmasi
          </Button>
        </Modal.Footer>
      </Modal.Wrapper>
    </Page>
  );
}
