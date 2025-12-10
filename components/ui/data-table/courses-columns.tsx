"use client"

import { Badge, BadgeProps } from "@/components/Badge"
import { Checkbox } from "@/components/Checkbox"
import { CourseStatus } from "@prisma/client"
import { CourseWithStats } from "@/features/admin/queries/get-all-courses"
import { ColumnDef, createColumnHelper } from "@tanstack/react-table"
import { DataTableColumnHeader } from "./DataTableColumnHeader"
import { DataTableRowActions } from "./DataTableRowActions"
import type { Row } from "@tanstack/react-table"

const columnHelper = createColumnHelper<CourseWithStats>()

export const createCoursesColumns = (
  onEdit?: (row: Row<CourseWithStats>) => void,
  onDelete?: (row: Row<CourseWithStats>) => void,
): ColumnDef<CourseWithStats>[] => [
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
  columnHelper.accessor("title", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Title" />
    ),
    enableSorting: true,
    enableHiding: false,
    meta: {
      className: "text-left",
      displayName: "Title",
    },
  }),
  columnHelper.accessor("courseCode", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Code" />
    ),
    enableSorting: true,
    meta: {
      className: "text-left",
      displayName: "Code",
    },
  }),
  columnHelper.accessor("category", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Category" />
    ),
    enableSorting: true,
    meta: {
      className: "text-left",
      displayName: "Category",
    },
  }),
  columnHelper.accessor("status", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    enableSorting: true,
    meta: {
      className: "text-left",
      displayName: "Status",
    },
    cell: ({ row }) => {
      const status = row.getValue("status") as CourseStatus
      const isPublished = row.original.isPublished
      const statusLabels: Record<CourseStatus, string> = {
        [CourseStatus.DRAFT]: "Draft",
        [CourseStatus.PUBLISHED]: isPublished ? "Published" : "Unpublished",
        [CourseStatus.ARCHIVED]: "Archived",
        [CourseStatus.SCHEDULED]: "Scheduled",
      }
      const statusVariants: Record<CourseStatus, BadgeProps["variant"]> = {
        [CourseStatus.DRAFT]: "neutral",
        [CourseStatus.PUBLISHED]: isPublished ? "success" : "warning",
        [CourseStatus.ARCHIVED]: "error",
        [CourseStatus.SCHEDULED]: "default",
      }
      return (
        <Badge variant={statusVariants[status]}>
          {statusLabels[status]}
        </Badge>
      )
    },
    filterFn: (row, columnId, filterValue) => {
      const status = row.getValue(columnId) as CourseStatus
      if (filterValue === "ALL") return true
      return status === filterValue
    },
  }),
  columnHelper.accessor("totalEnrollments", {
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Enrollments" />
    ),
    enableSorting: true,
    meta: {
      className: "text-right tabular-nums",
      displayName: "Enrollments",
    },
    cell: ({ getValue }) => {
      const value = getValue() as number
      return <span>{value.toLocaleString()}</span>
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

