"use client"

import {
  CommandBar,
  CommandBarBar,
  CommandBarCommand,
  CommandBarSeparator,
  CommandBarValue,
} from "@/components/CommandBar"
import { RowSelectionState, Table } from "@tanstack/react-table"

type DataTableBulkEditorProps<TData> = {
  table: Table<TData>
  rowSelection: RowSelectionState
  onEdit?: (rows: TData[]) => void
  onDelete?: (rows: TData[]) => void
}

function DataTableBulkEditor<TData>({
  table,
  rowSelection,
  onEdit,
  onDelete,
}: DataTableBulkEditorProps<TData>) {
  const hasSelectedRows = Object.keys(rowSelection).length > 0
  return (
    <CommandBar open={hasSelectedRows}>
      <CommandBarBar>
        <CommandBarValue>
          {Object.keys(rowSelection).length} selected
        </CommandBarValue>
        <CommandBarSeparator />
        {onEdit && (
          <>
            <CommandBarCommand
              label="Edit"
              action={() => {
                const selectedRows = table.getFilteredSelectedRowModel().rows.map(row => row.original)
                onEdit(selectedRows)
              }}
              shortcut={{ shortcut: "e" }}
            />
            <CommandBarSeparator />
          </>
        )}
        {onDelete && (
          <>
            <CommandBarCommand
              label="Delete"
              action={() => {
                const selectedRows = table.getFilteredSelectedRowModel().rows.map(row => row.original)
                onDelete(selectedRows)
              }}
              shortcut={{ shortcut: "d" }}
            />
            <CommandBarSeparator />
          </>
        )}
        <CommandBarCommand
          label="Reset"
          action={() => {
            table.resetRowSelection()
          }}
          shortcut={{ shortcut: "Escape", label: "esc" }}
          // don't disable this command
        />
      </CommandBarBar>
    </CommandBar>
  )
}

export { DataTableBulkEditor }

