"use client"

import { Badge, BadgeProps } from "@/components/Badge"
import { Checkbox } from "@/components/Checkbox"
import { Role } from "@prisma/client"
import { UserWithStats } from "@/features/admin/queries/get-all-users"
import { ColumnDef, createColumnHelper } from "@tanstack/react-table"
import { DataTableColumnHeader } from "./DataTableColumnHeader"
import { DataTableRowActions } from "./DataTableRowActions"
import { format } from "date-fns"
import type { Row } from "@tanstack/react-table"

const columnHelper = createColumnHelper<UserWithStats>()

export const createUsersColumns = (
  onEdit?: (row: Row<UserWithStats>) => void,
  onDelete?: (row: Row<UserWithStats>) => void,
): ColumnDef<UserWithStats>[] => [
  columnHelper.display({
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected()
            ? true
            : table.getIsSomePageRowsSelected()
              ? "indeterminate"
              : false
        }
        onCheckedChange={() => table.toggleAllPageRowsSelected()}
        className="translate-y-0.5"
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={() => row.toggleSelected()}
        className="translate-y-0.5"
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
    meta: {
      displayName: "Select",
    },
  }),
  columnHelper.accessor("displayName", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Name" />
    ),
    enableSorting: true,
    enableHiding: false,
    meta: {
      className: "text-left",
      displayName: "Name",
    },
  }),
  columnHelper.accessor("email", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Email" />
    ),
    enableSorting: true,
    meta: {
      className: "text-left",
      displayName: "Email",
    },
  }),
  columnHelper.accessor("role", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Role" />
    ),
    enableSorting: true,
    meta: {
      className: "text-left",
      displayName: "Role",
    },
    cell: ({ row }) => {
      const role = row.getValue("role") as Role
      const roleLabels: Record<Role, string> = {
        [Role.ADMIN]: "Admin",
        [Role.TEACHER]: "Teacher",
        [Role.STUDENT]: "Student",
      }
      const roleVariants: Record<Role, BadgeProps["variant"]> = {
        [Role.ADMIN]: "error",
        [Role.TEACHER]: "default",
        [Role.STUDENT]: "success",
      }
      return (
        <Badge variant={roleVariants[role]}>
          {roleLabels[role]}
        </Badge>
      )
    },
    filterFn: (row, columnId, filterValue) => {
      const value = row.getValue(columnId) as Role
      if (Array.isArray(filterValue)) {
        return filterValue.includes(value)
      }
      return value === filterValue
    },
  }),
  columnHelper.accessor("suspended", {
    id: "status",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    enableSorting: true,
    meta: {
      className: "text-left",
      displayName: "Status",
    },
    cell: ({ row }) => {
      const suspended = row.original.suspended
      return (
        <Badge variant={suspended ? "warning" : "success"}>
          {suspended ? "Suspended" : "Active"}
        </Badge>
      )
    },
    filterFn: (row, columnId, filterValue) => {
      const suspended = row.original.suspended
      if (filterValue === "active") return !suspended
      if (filterValue === "suspended") return suspended
      return true
    },
  }),
  columnHelper.accessor("department", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Department" />
    ),
    enableSorting: false,
    meta: {
      className: "text-left",
      displayName: "Department",
    },
  }),
  columnHelper.accessor("lastLogin", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Last login" />
    ),
    enableSorting: false,
    meta: {
      className: "tabular-nums",
      displayName: "Last login",
    },
    cell: ({ getValue }) => {
      const value = getValue() as Date | null
      if (!value) return <span className="text-gray-400">Never</span>
      return <span>{format(value, "MMM d, yyyy")}</span>
    },
  }),
  columnHelper.display({
    id: "edit",
    header: "Edit",
    enableSorting: false,
    enableHiding: false,
    meta: {
      className: "text-right",
      displayName: "Edit",
    },
    cell: ({ row }) => (
      <DataTableRowActions
        row={row}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    ),
  }),
]

