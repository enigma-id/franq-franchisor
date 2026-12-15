import config from "@/services/table/const";
import { Badge, Dropdown, Toggle } from "@/components/ui";
import { MoreVertical, Pencil, Trash } from "lucide-react";
import { formatDateTime } from "@/utils";
import type { OutletUserRow } from "@/services/types/outletUser";

const createTableConfig = ({
  outletId,
  onEdit,
  onDelete,
  onToggleActive,
  canManage,
}: {
  outletId: string;
  onEdit?: (row: OutletUserRow) => void;
  onDelete?: (row: OutletUserRow) => void;
  onToggleActive?: (row: OutletUserRow) => void;
  canManage?: boolean;
}) => ({
  ...config,
  url: `/outlet/${outletId}/users`,
  columns: {
    name: {
      title: "Nama",
      sortable: true,
      component: (row: OutletUserRow) => (
        <span className='font-semibold text-sm'>{row?.name || "-"}</span>
      ),
    },
    username: {
      title: "Username",
      sortable: true,
      component: (row: OutletUserRow) => (
        <span className='text-sm text-slate-600'>@{row?.username || "-"}</span>
      ),
    },
    role: {
      title: "Role",
      sortable: true,
      component: (row: OutletUserRow) => (
        <Badge variant={row?.role === "manager" ? "info" : "default"} size='sm'>
          {row?.role === "manager" ? "Manager" : "Kasir"}
        </Badge>
      ),
    },
    is_active: {
      title: "Status",
      sortable: true,
      align: "center",
      headerClass: "text-center",
      component: (row: OutletUserRow) => (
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
    },
    last_activity_at: {
      title: "Terakhir Aktif",
      sortable: true,
      component: (row: OutletUserRow) => (
        <span className='text-sm'>
          {row?.last_activity_at ? formatDateTime(row.last_activity_at) : "-"}
        </span>
      ),
    },
    action: {
      title: "",
      sortable: false,
      class: "text-right",
      align: "right",
      component: (row: OutletUserRow) => {
        if (!canManage) return null;

        return (
        <Dropdown
          trigger={
            <button className='p-2 rounded-lg hover:bg-slate-100 transition-colors'>
              <MoreVertical className='w-5 h-5 text-slate-600' />
            </button>
          }
          position='end'
          contentClassName='dropdown-content z-[100] menu p-2 shadow-2xl bg-white rounded-2xl !w-48 border border-slate-100 mt-2'
        >
          {canManage && (
            <Dropdown.Item
              onSelect={() => onEdit?.(row)}
              className='hover:bg-indigo-50 hover:text-indigo-600'
            >
              <button className='flex items-center py-1 gap-3 rounded-xl text-slate-700'>
                <div className='w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600'>
                  <Pencil className='w-4 h-4' />
                </div>
                <div className='flex flex-col items-start leading-tight'>
                  <span className='font-bold text-[13px]'>Edit</span>
                  <span className='text-[11px] text-slate-400'>
                    Ubah data kasir
                  </span>
                </div>
              </button>
            </Dropdown.Item>
          )}
          {canManage && (
            <Dropdown.Item
              onSelect={() => onDelete?.(row)}
              className='hover:bg-red-50 hover:text-red-600'
            >
              <button className='flex items-center gap-3 py-1 rounded-xl text-slate-700'>
                <div className='w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-600'>
                  <Trash className='w-4 h-4' />
                </div>
                <div className='flex flex-col items-start leading-tight'>
                  <span className='font-bold text-[13px]'>Hapus</span>
                  <span className='text-[11px] text-slate-400'>
                    Hapus kasir
                  </span>
                </div>
              </button>
            </Dropdown.Item>
          )}
        </Dropdown>
        );
      },
    },
  },
});

export default createTableConfig;
