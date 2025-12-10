"use client"

import { Button } from "@/components/Button"
import { Searchbar } from "@/components/Searchbar"
import { RiDownloadLine } from "@remixicon/react"
import { Table } from "@tanstack/react-table"
import { useState } from "react"
import { useDebouncedCallback } from "use-debounce"
import { DataTableFilter } from "./DataTableFilter"
import { ViewOptions } from "./DataTableViewOptions"

interface DataTableToolbarProps<TData> {
  table: Table<TData>
  searchColumn?: string
  searchPlaceholder?: string
}

export function Filterbar<TData>({ 
  table,
  searchColumn = "name",
  searchPlaceholder = "Search...",
}: DataTableToolbarProps<TData>) {
  const isFiltered = table.getState().columnFilters.length > 0
  const [searchTerm, setSearchTerm] = useState<string>("")

  const debouncedSetFilterValue = useDebouncedCallback((value) => {
    const searchCol = table.getAllColumns().find(col => col.id === searchColumn)
    searchCol?.setFilterValue(value)
  }, 300)

  const handleSearchChange = (event: any) => {
    const value = event.target.value
    setSearchTerm(value)
    debouncedSetFilterValue(value)
  }

  // Safely check if columns exist
  const roleColumn = table.getAllColumns().find(col => col.id === "role")
  const statusColumn = table.getAllColumns().find(col => col.id === "status")

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-x-6">
      <div className="flex w-full flex-col gap-2 sm:w-fit sm:flex-row sm:items-center">
        {roleColumn && roleColumn.getIsVisible() && (
          <DataTableFilter
            column={roleColumn}
            title="Role"
            options={[
              { label: "Admin", value: "ADMIN" },
              { label: "Teacher", value: "TEACHER" },
              { label: "Student", value: "STUDENT" },
            ]}
            type="select"
          />
        )}
        {statusColumn && statusColumn.getIsVisible() && (
          <DataTableFilter
            column={statusColumn}
            title="Status"
            options={
              // Check if this is a user status filter (active/suspended) or course status filter
              roleColumn ? [
                { label: "Active", value: "active" },
                { label: "Suspended", value: "suspended" },
              ] : [
                { label: "Draft", value: "DRAFT" },
                { label: "Published", value: "PUBLISHED" },
                { label: "Archived", value: "ARCHIVED" },
                { label: "Scheduled", value: "SCHEDULED" },
              ]
            }
            type="select"
          />
        )}
        {(() => {
          const searchCol = table.getAllColumns().find(col => col.id === searchColumn)
          return searchCol && searchCol.getIsVisible()
        })() && (
          <Searchbar
            type="search"
            placeholder={searchPlaceholder}
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full sm:max-w-[250px] sm:[&>input]:h-[30px]"
          />
        )}
        {isFiltered && (
          <Button
            variant="ghost"
            onClick={() => table.resetColumnFilters()}
            className="border border-gray-200 px-2 font-semibold text-indigo-600 sm:border-none sm:py-1 dark:border-gray-800 dark:text-indigo-500"
          >
            Clear filters
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          className="hidden gap-x-2 px-2 py-1.5 text-sm sm:text-xs lg:flex"
        >
          <RiDownloadLine className="size-4 shrink-0" aria-hidden="true" />
          Export
        </Button>
        <ViewOptions table={table} />
      </div>
    </div>
  )
}

