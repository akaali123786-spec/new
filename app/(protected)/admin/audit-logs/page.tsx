"use client"

import * as React from "react"
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table"
import { 
  ArrowUpDown, 
  ChevronDown, 
  Download, 
  Search, 
  Filter,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  FileText,
  Calendar,
  User,
  Globe,
  Info
} from "lucide-react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { Badge } from "@/components/Badge"
import { Label } from "@/components/ui/label"
import { toastSuccess, toastError } from "@/lib/toast-helpers"
import { cn } from "@/lib/utils"
import { getAuditLogs, type AuditLogResult } from "@/features/admin/audit-logs/queries/get-audit-logs"
import { AuditLogStatus } from "@prisma/client"

export type AuditLog = {
  id: string
  timestamp: string
  user: string
  userEmail: string | null
  action: string
  resource: string
  ipAddress: string | null
  userAgent: string | null
  status: "SUCCESS" | "FAILED" | "PENDING"
  details?: string | null
  metadata?: string | null
}

interface SummaryCardProps {
  label: string
  value: number
  icon: React.ReactNode
  color: "blue" | "green" | "red" | "orange"
}

function SummaryCard({ label, value, icon, color }: SummaryCardProps) {
  const colorSchemes = {
    blue: {
      bg: "bg-blue-50 dark:bg-blue-950/30",
      border: "border-blue-200 dark:border-blue-800",
      text: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-100 dark:bg-blue-900/50",
    },
    green: {
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
      border: "border-emerald-200 dark:border-emerald-800",
      text: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-100 dark:bg-emerald-900/50",
    },
    red: {
      bg: "bg-red-50 dark:bg-red-950/30",
      border: "border-red-200 dark:border-red-800",
      text: "text-red-600 dark:text-red-400",
      iconBg: "bg-red-100 dark:bg-red-900/50",
    },
    orange: {
      bg: "bg-orange-50 dark:bg-orange-950/30",
      border: "border-orange-200 dark:border-orange-800",
      text: "text-orange-600 dark:text-orange-400",
      iconBg: "bg-orange-100 dark:bg-orange-900/50",
    },
  }
  const scheme = colorSchemes[color]

  return (
    <div className={cn("rounded-lg border p-4", scheme.bg, scheme.border)}>
      <div className="flex items-center gap-3">
        <div className={cn("p-2 rounded-lg", scheme.iconBg, scheme.text)}>
          {icon}
        </div>
        <div>
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {value.toLocaleString()}
          </div>
          <div className={cn("text-sm font-medium", scheme.text)}>{label}</div>
        </div>
      </div>
    </div>
  )
}

export default function AuditLogsPage() {
  const [auditLogs, setAuditLogs] = React.useState<AuditLog[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [total, setTotal] = React.useState(0)
  const [page, setPage] = React.useState(1)
  const [limit, setLimit] = React.useState(50)
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "timestamp", desc: true },
  ])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({
    id: false, // Hide ID by default
  })
  const [rowSelection, setRowSelection] = React.useState({})
  const [searchInput, setSearchInput] = React.useState("")
  const [selectedLog, setSelectedLog] = React.useState<AuditLog | null>(null)
  const [isSheetOpen, setIsSheetOpen] = React.useState(false)
  const [exportOption, setExportOption] = React.useState<"all" | "current">("all")

  // Filter states
  const [statusFilter, setStatusFilter] = React.useState<string>("all")
  const [actionFilter, setActionFilter] = React.useState<string>("all")
  const [resourceFilter, setResourceFilter] = React.useState<string>("all")
  const [fromDate, setFromDate] = React.useState<Date | undefined>()
  const [toDate, setToDate] = React.useState<Date | undefined>()
  const [fromOpen, setFromOpen] = React.useState(false)
  const [toOpen, setToOpen] = React.useState(false)

  // Unique values for filters
  const [uniqueActions, setUniqueActions] = React.useState<string[]>([])
  const [uniqueResources, setUniqueResources] = React.useState<string[]>([])

  // Stats
  const [stats, setStats] = React.useState({
    total: 0,
    success: 0,
    failed: 0,
    pending: 0,
  })

  const loadAuditLogs = React.useCallback(async () => {
    try {
      setIsLoading(true)
      const result = await getAuditLogs({
        page,
        limit,
        search: searchInput || undefined,
        status: statusFilter !== "all" ? (statusFilter as AuditLogStatus) : undefined,
        action: actionFilter !== "all" ? actionFilter : undefined,
        resource: resourceFilter !== "all" ? resourceFilter : undefined,
        startDate: fromDate,
        endDate: toDate,
      })

      const mappedLogs: AuditLog[] = result.logs.map((log) => ({
        id: log.id,
        timestamp: log.timestamp,
        user: log.user,
        userEmail: log.userEmail,
        action: log.action,
        resource: log.resource,
        ipAddress: log.ipAddress || "",
        userAgent: log.userAgent || "",
        status: log.status,
        details: log.details || undefined,
        metadata: log.metadata || undefined,
      }))

      setAuditLogs(mappedLogs)
      setTotal(result.total)

      // Calculate stats from current results
      const successCount = mappedLogs.filter(l => l.status === "SUCCESS").length
      const failedCount = mappedLogs.filter(l => l.status === "FAILED").length
      const pendingCount = mappedLogs.filter(l => l.status === "PENDING").length
      setStats({
        total: result.total,
        success: successCount,
        failed: failedCount,
        pending: pendingCount,
      })

      // Extract unique actions and resources
      const actions = Array.from(new Set(mappedLogs.map(l => l.action))).sort()
      const resources = Array.from(new Set(mappedLogs.map(l => l.resource))).sort()
      if (actions.length > 0) setUniqueActions(prev => {
        const combined = Array.from(new Set([...prev, ...actions])).sort()
        return combined
      })
      if (resources.length > 0) setUniqueResources(prev => {
        const combined = Array.from(new Set([...prev, ...resources])).sort()
        return combined
      })
    } catch (error) {
      console.error("Failed to load audit logs:", error)
      toastError("Failed to load audit logs")
      setAuditLogs([])
    } finally {
      setIsLoading(false)
    }
  }, [page, limit, searchInput, statusFilter, actionFilter, resourceFilter, fromDate, toDate])

  // Debounce search input
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 500)
    return () => clearTimeout(timer)
  }, [searchInput])

  React.useEffect(() => {
    loadAuditLogs()
  }, [loadAuditLogs, debouncedSearch])

  const handleRowClick = (log: AuditLog) => {
    setSelectedLog(log)
    setIsSheetOpen(true)
  }

  const handleClearFilters = () => {
    setStatusFilter("all")
    setActionFilter("all")
    setResourceFilter("all")
    setFromDate(undefined)
    setToDate(undefined)
    setSearchInput("")
    setPage(1)
  }

  const hasActiveFilters = statusFilter !== "all" || actionFilter !== "all" || 
    resourceFilter !== "all" || fromDate || toDate || searchInput

  const exportToCSV = async () => {
    try {
      let logsToExport: AuditLog[] = []

      if (exportOption === "all") {
        const result = await getAuditLogs({
          page: 1,
          limit: 10000,
          search: searchInput || undefined,
          status: statusFilter !== "all" ? (statusFilter as AuditLogStatus) : undefined,
          action: actionFilter !== "all" ? actionFilter : undefined,
          resource: resourceFilter !== "all" ? resourceFilter : undefined,
          startDate: fromDate,
          endDate: toDate,
        })
        logsToExport = result.logs.map((log) => ({
          id: log.id,
          timestamp: log.timestamp,
          user: log.user,
          userEmail: log.userEmail,
          action: log.action,
          resource: log.resource,
          ipAddress: log.ipAddress || "",
          userAgent: log.userAgent || "",
          status: log.status,
          details: log.details || undefined,
          metadata: log.metadata || undefined,
        }))
      } else {
        logsToExport = auditLogs
      }

      const headers = [
        "ID",
        "Timestamp",
        "User",
        "Email",
        "Action",
        "Resource",
        "IP Address",
        "Status",
        "Details",
      ]
      const csvRows = [
        headers.join(","),
        ...logsToExport.map((log) => {
          const timestamp = new Date(log.timestamp).toLocaleString()
          return [
            log.id,
            `"${timestamp}"`,
            `"${log.user}"`,
            `"${log.userEmail || ""}"`,
            log.action,
            log.resource,
            log.ipAddress || "",
            log.status,
            `"${(log.details || "").replace(/"/g, '""')}"`,
          ].join(",")
        }),
      ]

      const csvContent = csvRows.join("\n")
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const link = document.createElement("a")
      const url = URL.createObjectURL(blob)
      link.setAttribute("href", url)
      link.setAttribute(
        "download",
        `audit_logs_${exportOption}_${new Date().toISOString().split("T")[0]}.csv`
      )
      link.style.visibility = "hidden"
      document.body.appendChild(link)
      link.click()
      setTimeout(() => {
        URL.revokeObjectURL(url)
        document.body.removeChild(link)
      }, 100)
      toastSuccess(`Exported ${logsToExport.length} audit log(s) to CSV`)
    } catch (error) {
      console.error("Failed to export CSV:", error)
      toastError("Failed to export CSV")
    }
  }

  const columns = React.useMemo<ColumnDef<AuditLog>[]>(
    () => [
      {
        accessorKey: "id",
        header: "ID",
        cell: ({ row }) => (
          <div className="font-mono text-xs text-muted-foreground">
            {row.getValue<string>("id").slice(0, 8)}...
          </div>
        ),
      },
      {
        accessorKey: "timestamp",
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-2 -ml-2"
          >
            <Calendar className="mr-2 h-4 w-4" />
            Timestamp
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        cell: ({ row }) => {
          const timestamp = new Date(row.getValue("timestamp"))
          return (
            <div className="flex flex-col">
              <span className="text-sm font-medium">
                {format(timestamp, "MMM dd, yyyy")}
              </span>
              <span className="text-xs text-muted-foreground">
                {format(timestamp, "hh:mm:ss a")}
              </span>
            </div>
          )
        },
      },
      {
        accessorKey: "user",
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-2 -ml-2"
          >
            <User className="mr-2 h-4 w-4" />
            User
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        cell: ({ row }) => {
          const user = row.getValue<string>("user")
          const email = row.original.userEmail
          return (
            <div className="flex flex-col">
              <span className="text-sm font-medium">{user}</span>
              {email && email !== user && (
                <span className="text-xs text-muted-foreground">{email}</span>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: "action",
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-2 -ml-2"
          >
            <Activity className="mr-2 h-4 w-4" />
            Action
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        cell: ({ row }) => {
          const action = row.getValue<string>("action")
          return (
            <Badge variant="default" className="font-mono text-xs">
              {action}
            </Badge>
          )
        },
      },
      {
        accessorKey: "resource",
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-2 -ml-2"
          >
            <FileText className="mr-2 h-4 w-4" />
            Resource
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        cell: ({ row }) => (
          <span className="text-sm">{row.getValue("resource")}</span>
        ),
      },
      {
        accessorKey: "ipAddress",
        header: () => (
          <div className="flex items-center">
            <Globe className="mr-2 h-4 w-4" />
            IP Address
          </div>
        ),
        cell: ({ row }) => {
          const ipAddress = row.getValue<string>("ipAddress")
          return (
            <span className="font-mono text-xs text-muted-foreground">
              {ipAddress || "—"}
            </span>
          )
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const status = row.getValue<string>("status")
          return status === "SUCCESS" ? (
            <Badge variant="success" className="gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Success
            </Badge>
          ) : status === "FAILED" ? (
            <Badge variant="error" className="gap-1">
              <XCircle className="h-3 w-3" />
              Failed
            </Badge>
          ) : (
            <Badge variant="default" className="gap-1">
              <Clock className="h-3 w-3" />
              Pending
            </Badge>
          )
        },
      },
      {
        accessorKey: "details",
        header: () => (
          <div className="flex items-center">
            <Info className="mr-2 h-4 w-4" />
            Details
          </div>
        ),
        cell: ({ row }) => {
          const details = row.getValue<string | undefined>("details")
          return (
            <div className="max-w-[200px] truncate text-sm text-muted-foreground">
              {details || "—"}
            </div>
          )
        },
      },
    ],
    []
  )

  const table = useReactTable({
    data: auditLogs,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  })

  return (
    <div className="w-full space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">
            Audit Logs
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor and track all system activities and changes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadAuditLogs}
            disabled={isLoading}
          >
            <RefreshCw className={cn("h-4 w-4 mr-2", isLoading && "animate-spin")} />
            Refresh
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuRadioGroup
                value={exportOption}
                onValueChange={(value) => setExportOption(value as "all" | "current")}
              >
                <DropdownMenuRadioItem value="all">All Records</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="current">Current Page</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={exportToCSV} className="cursor-pointer">
                <Download className="mr-2 h-4 w-4" />
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-md border p-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Filters</span>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="ml-auto text-xs h-7"
            >
              Clear all
            </Button>
          )}
        </div>
        
        <div className="flex flex-wrap items-end gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <Label className="text-xs text-muted-foreground mb-1.5 block">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
          </div>

          {/* Date Range - From */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">From Date</Label>
            <Popover open={fromOpen} onOpenChange={setFromOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-[160px] h-9 justify-start text-left font-normal",
                    !fromDate && "text-muted-foreground"
                  )}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {fromDate ? format(fromDate, "MMM dd, yyyy") : "Start date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  mode="single"
                  selected={fromDate}
                  onSelect={(date) => {
                    setFromDate(date)
                    setFromOpen(false)
                    setPage(1)
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Date Range - To */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">To Date</Label>
            <Popover open={toOpen} onOpenChange={setToOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-[160px] h-9 justify-start text-left font-normal",
                    !toDate && "text-muted-foreground"
                  )}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {toDate ? format(toDate, "MMM dd, yyyy") : "End date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  mode="single"
                  selected={toDate}
                  onSelect={(date) => {
                    setToDate(date)
                    setToOpen(false)
                    setPage(1)
                  }}
                  disabled={(date) => (fromDate ? date < fromDate : false)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Status Filter */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">Status</Label>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-[130px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="SUCCESS">Success</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Action Filter */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">Action</Label>
            <Select
              value={actionFilter}
              onValueChange={(value) => {
                setActionFilter(value)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-[150px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                {uniqueActions.map((action) => (
                  <SelectItem key={action} value={action}>
                    {action}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Resource Filter */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">Resource</Label>
            <Select
              value={resourceFilter}
              onValueChange={(value) => {
                setResourceFilter(value)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-[150px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Resources</SelectItem>
                {uniqueResources.map((resource) => (
                  <SelectItem key={resource} value={resource}>
                    {resource}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Column Visibility */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">Columns</Label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="h-9">
                  Columns
                  <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {table
                  .getAllColumns()
                  .filter((column) => column.getCanHide())
                  .map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      className="capitalize"
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) => column.toggleVisibility(!!value)}
                    >
                      {column.id === "ipAddress" ? "IP Address" : column.id}
                    </DropdownMenuCheckboxItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-2">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent"></div>
              <span className="text-sm text-muted-foreground">Loading audit logs...</span>
            </div>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id} className="bg-muted/50 hover:bg-muted/50">
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id} className="text-xs font-semibold">
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => handleRowClick(row.original)}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="py-3">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="h-32 text-center">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <Activity className="h-8 w-8" />
                        <span>No audit logs found</span>
                        {hasActiveFilters && (
                          <Button variant="link" size="sm" onClick={handleClearFilters}>
                            Clear filters
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t bg-muted/30">
              <div className="flex items-center gap-4">
                <div className="text-sm text-muted-foreground">
                  Showing <span className="font-medium">{((page - 1) * limit) + 1}</span> to{" "}
                  <span className="font-medium">{Math.min(page * limit, total)}</span> of{" "}
                  <span className="font-medium">{total}</span> entries
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="page-size" className="text-sm text-muted-foreground">
                    Per page:
                  </Label>
                  <Select
                    value={limit.toString()}
                    onValueChange={(value) => {
                      setLimit(Number(value))
                      setPage(1)
                    }}
                  >
                    <SelectTrigger id="page-size" className="w-[70px] h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                      <SelectItem value="200">200</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(1)}
                  disabled={page <= 1}
                >
                  First
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                >
                  Previous
                </Button>
                <div className="flex items-center gap-2 px-2">
                  <span className="text-sm text-muted-foreground">Page</span>
                  <Input
                    type="number"
                    min={1}
                    max={Math.ceil(total / limit)}
                    value={page}
                    onChange={(e) => {
                      const newPage = Number(e.target.value)
                      const maxPage = Math.ceil(total / limit)
                      if (newPage >= 1 && newPage <= maxPage) {
                        setPage(newPage)
                      }
                    }}
                    className="w-14 h-8 text-center"
                  />
                  <span className="text-sm text-muted-foreground">
                    of {Math.ceil(total / limit) || 1}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= Math.ceil(total / limit)}
                >
                  Next
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.ceil(total / limit))}
                  disabled={page >= Math.ceil(total / limit)}
                >
                  Last
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Detail Sheet */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="pb-4 border-b">
            <SheetTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Audit Log Details
            </SheetTitle>
            <SheetDescription>
              Complete information about this activity
            </SheetDescription>
          </SheetHeader>
          {selectedLog && (
            <div className="py-6 space-y-6">
              {/* Status Badge */}
              <div className="flex items-center gap-3">
                {selectedLog.status === "SUCCESS" ? (
                  <Badge variant="success" className="gap-1 text-sm px-3 py-1">
                    <CheckCircle2 className="h-4 w-4" />
                    Success
                  </Badge>
                ) : selectedLog.status === "FAILED" ? (
                  <Badge variant="error" className="gap-1 text-sm px-3 py-1">
                    <XCircle className="h-4 w-4" />
                    Failed
                  </Badge>
                ) : (
                  <Badge variant="default" className="gap-1 text-sm px-3 py-1">
                    <Clock className="h-4 w-4" />
                    Pending
                  </Badge>
                )}
                <span className="text-sm text-muted-foreground">
                  {format(new Date(selectedLog.timestamp), "MMM dd, yyyy 'at' hh:mm:ss a")}
                </span>
              </div>

              {/* Log ID */}
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                  Log ID
                </Label>
                <p className="text-sm font-mono bg-muted p-3 rounded-md break-all">
                  {selectedLog.id}
                </p>
              </div>

              {/* User Info */}
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                  User
                </Label>
                <div className="bg-muted p-3 rounded-md space-y-1">
                  <p className="text-sm font-medium">{selectedLog.user}</p>
                  {selectedLog.userEmail && selectedLog.userEmail !== selectedLog.user && (
                    <p className="text-xs text-muted-foreground">{selectedLog.userEmail}</p>
                  )}
                </div>
              </div>

              {/* Action & Resource */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                    Action
                  </Label>
                  <Badge variant="default" className="font-mono text-sm">
                    {selectedLog.action}
                  </Badge>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                    Resource
                  </Label>
                  <p className="text-sm font-medium">{selectedLog.resource}</p>
                </div>
              </div>

              {/* IP Address */}
              {selectedLog.ipAddress && (
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                    IP Address
                  </Label>
                  <p className="text-sm font-mono bg-muted p-3 rounded-md">
                    {selectedLog.ipAddress}
                  </p>
                </div>
              )}

              {/* User Agent */}
              {selectedLog.userAgent && (
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                    User Agent
                  </Label>
                  <p className="text-xs font-mono bg-muted p-3 rounded-md break-all">
                    {selectedLog.userAgent}
                  </p>
                </div>
              )}

              {/* Details */}
              {selectedLog.details && (
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                    Details
                  </Label>
                  <p className="text-sm bg-muted p-3 rounded-md whitespace-pre-wrap">
                    {selectedLog.details}
                  </p>
                </div>
              )}

              {/* Metadata */}
              {selectedLog.metadata && (
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                    Metadata
                  </Label>
                  <pre className="text-xs font-mono bg-muted p-3 rounded-md overflow-x-auto">
                    {JSON.stringify(JSON.parse(selectedLog.metadata), null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
