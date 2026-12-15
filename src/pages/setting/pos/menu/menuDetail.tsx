import React, { useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Loader2, Package, Store } from "lucide-react";
import { Page } from "@/components/app/layout";
import { useProduct } from "@/services/product/hooks";
import { Button, Badge } from "@/components/ui";
import { formatCurrency, formatDateTime } from "@/utils";
import type { ProductDetail, POSMenuDetail } from "@/services/types";
import { useCanManage, useHasFranchisor } from "@/utils/permission";
import { MENU } from "@/utils/permissions";

const POSMenuDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const hasFranchisor = useHasFranchisor();
  const canManageFranchise = useCanManage(MENU.franchise);
  const canManage = hasFranchisor || canManageFranchise;
  const { show, showResult } = useProduct();
  const { data, isLoading } = showResult;

  const detail = data?.data as ProductDetail | undefined;
  const menu = detail?.menu as POSMenuDetail | undefined;
  // Harga dasar = item.base_price (non-addon); addon tidak punya item/catalog
  // sehingga memakai menu.base_price. `menu.base_price` non-addon diturunkan dari
  // ingredient = catalog.unit_price, jadi tidak bisa dipakai sebagai harga dasar.
  const item = detail?.item ?? null;
  const catalog = detail?.catalog ?? null;

  const priceStats = useMemo(
    () => [
      {
        label: "Harga Dasar",
        value: formatCurrency(item?.base_price ?? menu?.base_price ?? 0),
      },
      {
        label: "Harga Beli Outlet",
        value: catalog ? formatCurrency(catalog.unit_price) : "-",
      },
      {
        label: "Harga Produksi",
        value: catalog ? formatCurrency(catalog.production_price) : "-",
      },
    ],
    [menu, item, catalog],
  );

  useEffect(() => {
    if (id) {
      show({ id });
    }
  }, [id, show]);

  if (isLoading) {
    return (
      <Page className='h-full flex items-center justify-center'>
        <Loader2 className='animate-spin text-primary' size={48} />
      </Page>
    );
  }

  if (!menu) {
    return (
      <Page className='h-full flex items-center justify-center'>
        <p className='text-slate-500'>Data menu tidak ditemukan.</p>
      </Page>
    );
  }

  return (
    <Page className='h-full flex flex-col min-h-0 bg-slate-50'>
      <Page.Header
        category='Settings'
        title={menu.name}
        backTo={() => navigate(-1)}
        action={
          <div className='flex gap-4'>
            {canManage && (
              <Button
                variant='primary'
                onClick={() => navigate(`/setting/pos/menu/update/${id}`)}
              >
                Edit Menu
              </Button>
            )}
          </div>
        }
      />
      <Page.Body className='p-6 space-y-6'>
        {/* TOP SECTION: Header & Meta */}
        <div className='grid grid-cols-12 gap-6'>
          <div className='col-span-8 card-info p-6 flex flex-col justify-between'>
            <div>
              <Badge
                variant={menu.is_active ? "success" : "error"}
                className='mb-4'
              >
                ● {menu.is_active ? "Active" : "Inactive"}
              </Badge>
              <div className='flex items-start gap-4'>
                {menu.image && (
                  <img
                    src={menu.image}
                    alt={menu.name}
                    className='w-20 h-20 rounded-xl object-cover border border-slate-100'
                  />
                )}
                <div>
                  <h1 className='text-2xl font-bold'>{menu.name}</h1>
                  <div className='flex gap-4 mt-2'>
                    <Badge variant='info'>Code: {menu.code}</Badge>
                    <Badge variant='default'>
                      Category: {menu.category?.name || "-"}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
            <div className='mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3'>
              {priceStats.map((stat) => (
                <div
                  key={stat.label}
                  className='rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3'
                >
                  <p className='text-[11px] font-semibold uppercase tracking-wider text-slate-400'>
                    {stat.label}
                  </p>
                  <p className='mt-1 text-lg font-bold text-indigo-600 truncate'>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
            <dl className='mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4'>
              <div>
                <dt className='text-[11px] font-semibold uppercase tracking-wider text-slate-400'>
                  Vatable
                </dt>
                <dd className='mt-0.5 text-sm font-semibold text-slate-700'>
                  {menu.is_vatable ? "Yes" : "No"}
                </dd>
              </div>
              <div>
                <dt className='text-[11px] font-semibold uppercase tracking-wider text-slate-400'>
                  Additional
                </dt>
                <dd className='mt-0.5 text-sm font-semibold text-slate-700'>
                  {menu.is_additional ? "Yes" : "No"}
                </dd>
              </div>
            </dl>
          </div>
          <div className='col-span-4 card-info p-6'>
            <dl className='space-y-1'>
              <div className='info-row'>
                <dt className='info-label'>Created By</dt>
                <dd className='info-value'>{menu.created_by}</dd>
              </div>
              <div className='info-row'>
                <dt className='info-label'>Updated By</dt>
                <dd className='info-value'>{menu.updated_by || "-"}</dd>
              </div>
              <div className='info-row'>
                <dt className='info-label'>Created At</dt>
                <dd className='info-value'>
                  {formatDateTime(menu.created_at)}
                </dd>
              </div>
              <div className='info-row'>
                <dt className='info-label'>Updated At</dt>
                <dd className='info-value'>
                  {formatDateTime(menu.updated_at)}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Content Tabs Area */}
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
          <div className='lg:col-span-2 space-y-6'>
            {/* Add-ons */}
            {!menu?.is_additional && (
              <div className='card-info p-6'>
                <div className='card-section-header'>
                  <div className='card-section-icon'>
                    <Package size={18} />
                  </div>
                  <h3 className='card-section-title'>Add-ons</h3>
                </div>
                {menu.addon_groups && menu.addon_groups.length > 0 ? (
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    {menu.addon_groups.map((group, i) => (
                      <div
                        key={i}
                        className='bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2'
                      >
                        <div className='flex justify-between items-center'>
                          <p className='font-bold text-slate-800 text-sm'>
                            {group.name}
                          </p>
                          <Badge variant='accent' className='text-[10px]'>
                            {group.type}
                          </Badge>
                        </div>
                        {group.items.map((item, j) => (
                          <div
                            key={j}
                            className='flex items-center gap-2 border-t pt-2 border-slate-200'
                          >
                            <div>
                              <p className='text-xs font-medium text-slate-800'>
                                {item.addon_menu?.name}
                              </p>
                              <p className='text-[10px] text-slate-500'>
                                {formatCurrency(
                                  item.addon_menu?.base_price || 0,
                                )}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className='text-slate-400 text-sm italic'>No add-ons.</p>
                )}
              </div>
            )}
          </div>

          <div className='space-y-6'>
            {/* Channel Pricing */}
            <div className='card-info p-6'>
              <div className='card-section-header'>
                <div className='card-section-icon'>
                  <Store size={18} />
                </div>
                <h3 className='card-section-title'>Channel Prices</h3>
              </div>
              <div className='space-y-3'>
                {menu.channel_prices?.map((cp) => (
                  <div
                    key={cp.id}
                    className='flex justify-between items-center bg-slate-50 p-3 rounded-xl'
                  >
                    <span className='text-sm font-medium text-slate-700'>
                      {cp.pos_channel?.name}
                    </span>
                    <span className='text-sm font-bold text-indigo-600'>
                      {formatCurrency(cp.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Page.Body>
    </Page>
  );
};

export default POSMenuDetailPage;
