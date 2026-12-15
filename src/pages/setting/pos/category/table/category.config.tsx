import config from "@/services/table/const";
import type { POSCategoryDetail } from "@/services/types/pos";
import { Dropdown, Toggle } from "@/components/ui";
import { Check, Edit, Layers, MoreVertical, Trash } from "lucide-react";

const createTableConfig = ({
  lockFilter,
  filter,
  onClick,
  onRemove,
  onToggleActive,
  canManage,
}: {
  lockFilter?: Record<string, unknown>;
  filter?: Record<string, unknown>;
  onClick?: (row: POSCategoryDetail) => void;
  onRemove?: (row: POSCategoryDetail) => void;
  onToggleActive?: (row: POSCategoryDetail) => void;
  canManage?: boolean;
}) => ({
  ...config,
  url: "/pos/category",
  lockFilter,
  filter,
  columns: {
    name: {
      title: "Nama Kategori",
      sortable: true,
      component: (row: POSCategoryDetail) => (
        <div className='flex items-center gap-3'>
          <div className='w-8 h-8 rounded-lg bg-blue-50 text-blue-500 flex items-center justify-center shrink-0'>
            <Layers size={16} />
          </div>
          <span className='font-bold text-slate-700'>{row.name}</span>
        </div>
      ),
    },
    point_percentage: {
      title: "Point %",
      sortable: true,
      class: "font-mono",
      component: (row: POSCategoryDetail) => (
        <span className='text-slate-600'>{row?.point_percentage ?? 0}%</span>
      ),
    },
    is_non_bagi_hasil: {
      title: "Non Bagi Hasil",
      sortable: true,
      align: "center",
      component: (row: POSCategoryDetail) => (
        <div className='flex justify-center items-center'>
          {row?.is_non_bagi_hasil ? (
            <Check className='w-4 h-4 text-emerald-600' />
          ) : (
            <span className='text-slate-400'>-</span>
          )}
        </div>
      ),
    },
    is_active: {
      title: "Status",
      sortable: true,
      component: (row: POSCategoryDetail) => (
        <div className='flex justify-center items-center'>
          <Toggle
            checked={!!row?.is_active}
            onChange={() => onToggleActive?.(row)}
            disabled={!canManage}
            variant='success'
            size='sm'
          />
        </div>
      ),
      align: "center",
    },
    actions: {
      title: "",
      width: 50,
      sortable: false,
      component: (row: POSCategoryDetail) => {
        if (!canManage) return null;

        return (
        <Dropdown
          trigger={
            <button className='p-2 rounded-lg hover:bg-slate-100 transition-colors'>
              <MoreVertical className='w-5 h-5 text-slate-600' />
            </button>
          }
          position='end'
          contentClassName='dropdown-content z-[100] menu p-2 shadow-2xl bg-white rounded-2xl !w-56 border border-slate-100 mt-2'
        >
          {canManage && (
            <Dropdown.Item
              onSelect={() => onClick?.(row)}
              className='hover:bg-indigo-50 hover:text-indigo-600'
            >
              <button className='flex items-center py-1 gap-3 rounded-xl text-slate-700'>
                <div className='w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600'>
                  <Edit className='w-4 h-4' />
                </div>
                <div className='flex flex-col items-start leading-tight'>
                  <span className='font-bold text-[13px]'>Edit</span>
                  <span className='text-[11px] text-slate-400'>
                    Modify category info
                  </span>
                </div>
              </button>
            </Dropdown.Item>
          )}
          {canManage && (
            <>
              <div className='my-1 border-t border-slate-50'></div>
              <Dropdown.Item
                onSelect={() => onRemove?.(row)}
                className='hover:bg-red-50 hover:text-red-600'
              >
                <button className='flex items-center gap-3 py-1 rounded-xl text-slate-700'>
                  <div className='w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-600'>
                    <Trash className='w-4 h-4' />
                  </div>
                  <div className='flex flex-col items-start leading-tight'>
                    <span className='font-bold text-[13px]'>Delete</span>
                    <span className='text-[11px] text-slate-400'>
                      Remove category
                    </span>
                  </div>
                </button>
              </Dropdown.Item>
            </>
          )}
        </Dropdown>
        );
      },
    },
  },
});

export default createTableConfig;
