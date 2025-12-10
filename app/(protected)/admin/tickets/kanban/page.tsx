'use client';

/**
 * Admin Tickets Kanban Board
 * 
 * Professional ticket management system for school administrators.
 * Features:
 * - Drag-and-drop ticket status management
 * - Automatic comment generation on status changes
 * - Simplified ticket editing interface
 * - School-specific ticket categories and departments
 * - Priority and SLA tracking
 */

import * as React from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge-2';
import { Button } from '@/components/ui/button-1';
import {
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHandle,
  KanbanItem,
  KanbanItemHandle,
  KanbanOverlay,
  type KanbanMoveEvent,
} from '@/components/ui/kanban';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Combobox } from '@/components/ui/combobox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  GripVertical,
  Search,
  Filter,
  Calendar,
  User,
  Send,
  Plus,
  MessageSquare,
  LayoutGrid,
  Table as TableIcon,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Archive,
  CheckSquare,
  X,
  CalendarDays,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { type Ticket, type TicketTimelineEvent } from '@/app/(protected)/(students)/tickets/page';
import { getTickets } from '@/features/tickets/queries/get-tickets';
import { getAllStudents } from '@/features/admin/students/queries/get-all-students';
import { createTicket } from '@/features/tickets/mutations/create-ticket';
import { getStaffForAssignment } from '@/features/tickets/queries/get-staff-for-assignment';
import { updateTicket } from '@/features/tickets/mutations/update-ticket';
import { createComment } from '@/features/tickets/mutations/create-comment';
import { bulkUpdateTickets, archiveResolvedTickets } from '@/features/tickets/mutations/bulk-update-tickets';
import { TicketStatus } from '@prisma/client';

// Toast helpers
const toastSuccess = (message: string) => toast.success(message);
const toastError = (message: string) => toast.error(message);

// ============================================================================
// Types & Interfaces
// ============================================================================

interface Task {
  id: string;
  title: string;
  priority: 'low' | 'medium' | 'high';
  description?: string;
  assignee?: string;
  assigneeAvatar?: string;
  dueDate?: string;
  ticketId: number;
  type: string;
  department?: string;
}

interface StaffMember {
  id: string;
  name: string;
  email: string;
  department: string;
  role: string;
  currentWorkload: number;
  openTickets: number;
  inProgressTickets: number;
}

interface TicketFormData {
  title: string;
  description: string;
  type: string;
  priority: 'low' | 'medium' | 'high';
  department: string;
  assignee: string;
  studentId: string;
}

interface Student {
  id: string;
  displayName: string;
  email: string;
  grade: string;
  section: string;
}

// ============================================================================
// Constants & Configuration
// ============================================================================

const COLUMNS = {
  open: 'Open Queue',
  inProgress: 'In Progress',
  resolved: 'Resolved',
} as const;

type ColumnId = keyof typeof COLUMNS;

/**
 * School departments for ticket categorization
 */
const DEPARTMENTS = [
  { value: 'it', label: 'IT Support', icon: '💻' },
  { value: 'academic', label: 'Academic Affairs', icon: '📚' },
  { value: 'administrative', label: 'Administration', icon: '📋' },
  { value: 'facilities', label: 'Facilities & Maintenance', icon: '🏢' },
  { value: 'student-services', label: 'Student Services', icon: '🎓' },
  { value: 'finance', label: 'Finance & Billing', icon: '💰' },
  { value: 'library', label: 'Library', icon: '📖' },
  { value: 'security', label: 'Security', icon: '🔒' },
] as const;


// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Maps ticket status to kanban column ID
 */
function getTicketColumn(status: Ticket['status']): ColumnId {
  switch (status) {
    case 'Open':
      return 'open';
    case 'In Progress':
      return 'inProgress';
    case 'Resolved':
    case 'Closed':
      return 'resolved';
    default:
      return 'open';
  }
}

/**
 * Maps kanban column ID to ticket status
 */
function getColumnStatus(columnId: string): Ticket['status'] {
  switch (columnId) {
    case 'open':
      return 'Open';
    case 'inProgress':
      return 'In Progress';
    case 'resolved':
      return 'Resolved';
    default:
      return 'Open';
  }
}

/**
 * Gets column display name from ID
 */
function getColumnName(columnId: string): string {
  return COLUMNS[columnId as ColumnId] || columnId;
}

/**
 * Maps database ticket status to UI status
 */
function mapDbStatusToUIStatus(dbStatus: string): Ticket['status'] {
  switch (dbStatus) {
    case 'OPEN':
      return 'Open';
    case 'IN_PROGRESS':
      return 'In Progress';
    case 'RESOLVED':
      return 'Resolved';
    default:
      return 'Open';
  }
}

/**
 * Maps database priority to UI priority
 */
function mapDbPriorityToUIPriority(dbPriority: string): 'low' | 'medium' | 'high' {
  switch (dbPriority) {
    case 'LOW':
      return 'low';
    case 'MEDIUM':
      return 'medium';
    case 'HIGH':
      return 'high';
    default:
      return 'medium';
  }
}

/**
 * Maps database ticket to UI Ticket format
 */
function mapDbTicketToUITicket(dbTicket: any): Ticket {
  // Get student info
  const studentName = `${dbTicket.createdBy?.firstName || ''} ${dbTicket.createdBy?.lastName || ''}`.trim();
  const rollNumber = dbTicket.createdBy?.enrollments?.[0]?.rollNumber || '';
  const studentDisplay = rollNumber ? `${studentName} (${rollNumber})` : studentName;

  // Build timeline from history and comments
  const allEvents: Array<{ type: 'history' | 'comment'; data: any; date: Date }> = [];

  // Add history events
  (dbTicket.history || []).forEach((h: any) => {
    allEvents.push({
      type: 'history',
      data: h,
      date: new Date(h.createdAt),
    });
  });

  // Add comment events
  (dbTicket.comments || []).forEach((c: any) => {
    allEvents.push({
      type: 'comment',
      data: c,
      date: new Date(c.createdAt),
    });
  });

  // Sort all events by date (ascending - oldest first)
  allEvents.sort((a, b) => a.date.getTime() - b.date.getTime());

  // Convert to timeline events
  const timeline: TicketTimelineEvent[] = allEvents.map((event, index) => {
    let eventId = 0;
    const idString = event.data.id || `${event.type}-${index}`;
    for (let i = 0; i < idString.length; i++) {
      eventId = ((eventId << 5) - eventId) + idString.charCodeAt(i);
      eventId = eventId & eventId;
    }
    eventId = Math.abs(eventId) % 1000000;

    if (event.type === 'comment') {
      const comment = event.data;
      const commenterName = comment.createdByStaff?.name ||
        (comment.createdByStudent ? `${comment.createdByStudent.firstName} ${comment.createdByStudent.lastName}` : 'Unknown');
      return {
        id: eventId,
        date: formatDate(comment.createdAt),
        title: 'Comment Added',
        description: comment.content,
        status: dbTicket.status ? mapDbStatusToUIStatus(dbTicket.status) : 'Open',
      };
    } else {
      const history = event.data;
      // Check if this is an assignment change
      if (history.description?.includes('assigned to') || history.description?.includes('unassigned')) {
        return {
          id: eventId,
          date: formatDate(history.createdAt),
          title: 'Assignment Changed',
          description: history.description,
          status: mapDbStatusToUIStatus(history.status),
        };
      }
      return {
        id: eventId,
        date: formatDate(history.createdAt),
        title: `Status Updated: ${mapDbStatusToUIStatus(history.status)}`,
        description: history.description || `Status changed to ${mapDbStatusToUIStatus(history.status)}`,
        status: mapDbStatusToUIStatus(history.status),
      };
    }
  });

  // Add initial creation event at the beginning
  const creationId = dbTicket.id ? (() => {
    let id = 0;
    for (let i = 0; i < dbTicket.id.length; i++) {
      id = ((id << 5) - id) + dbTicket.id.charCodeAt(i);
      id = id & id;
    }
    return Math.abs(id) % 1000000;
  })() : 999999;

  // Check if created by admin (description contains "administrator")
  const firstHistory = dbTicket.history?.[0];
  const isAdminCreated = firstHistory?.description?.includes('administrator') || false;

  timeline.unshift({
    id: creationId,
    date: formatDate(dbTicket.createdAt),
    title: 'Ticket Created',
    description: isAdminCreated
      ? `Created by Admin for ${studentDisplay}`
      : `Ticket created by ${studentDisplay}`,
    status: 'Open',
  });

  // Convert string ID to number for compatibility (use hash of string ID)
  const stringId = dbTicket.id;
  let numericId = 0;
  for (let i = 0; i < stringId.length; i++) {
    numericId = ((numericId << 5) - numericId) + stringId.charCodeAt(i);
    numericId = numericId & numericId; // Convert to 32-bit integer
  }
  numericId = Math.abs(numericId) % 1000000; // Keep it reasonable

  return {
    id: numericId,
    date: formatDate(dbTicket.createdAt),
    title: dbTicket.title,
    description: dbTicket.description,
    status: mapDbStatusToUIStatus(dbTicket.status),
    type: dbTicket.type.replace(/_/g, ' '), // Convert ACADEMIC_ISSUE to "ACADEMIC ISSUE"
    subOption: dbTicket.subOption.replace(/_/g, ' '),
    subject: dbTicket.title,
    timeline,
    assignedToId: dbTicket.assignedTo?.id || null,
    assignedToName: dbTicket.assignedTo?.name || null,
    _stringId: dbTicket.id, // Store original string ID for database operations
    _createdAt: dbTicket.createdAt, // Store raw date for sorting
  } as Ticket & { _createdAt: Date };
}

/**
 * Converts ticket to task format for kanban board
 */
function ticketToTask(ticket: Ticket): Task {
  let priority: 'low' | 'medium' | 'high' = 'medium';

  // Determine priority based on ticket type
  if (ticket.type === 'Technical Issue') priority = 'high';
  else if (ticket.type === 'Administrative') priority = 'low';
  else if (ticket.type === 'Facilities') priority = 'high';

  // Determine department based on ticket type
  let department = 'administrative';
  if (ticket.type === 'Technical Issue') department = 'it';
  else if (ticket.type === 'Academic Inquiry') department = 'academic';
  else if (ticket.type === 'Facilities') department = 'facilities';

  // Get assigned staff name from ticket
  const assignedName = (ticket as any).assignedToName || 'Unassigned';

  return {
    id: String(ticket.id),
    title: ticket.title,
    priority,
    description: ticket.description,
    assignee: assignedName,
    dueDate: ticket.date,
    ticketId: ticket.id,
    type: ticket.type,
    department,
  };
}

/**
 * Formats date for display
 */
function formatDate(date: string | Date | null | undefined): string {
  if (!date) return 'Unknown date';
  if (typeof date === 'string') return date;
  if (date instanceof Date) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  // Handle Prisma DateTime (which is a Date object)
  const dateObj = new Date(date);
  return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Creates an automatic comment when ticket status changes
 */
function createStatusChangeComment(
  fromStatus: Ticket['status'],
  toStatus: Ticket['status'],
  adminName: string = 'Administrator'
): TicketTimelineEvent {
  const now = new Date();
  const dateStr = formatDate(now);

  let description = '';
  if (fromStatus === 'Open' && toStatus === 'In Progress') {
    description = `Ticket moved from Open Queue to In Progress by ${adminName}. Work has begun on this ticket.`;
  } else if (fromStatus === 'In Progress' && toStatus === 'Resolved') {
    description = `Ticket marked as Resolved by ${adminName}. Issue has been completed and verified.`;
  } else if (fromStatus === 'Open' && toStatus === 'Resolved') {
    description = `Ticket moved directly from Open Queue to Resolved by ${adminName}.`;
  } else {
    description = `Status changed from ${fromStatus} to ${toStatus} by ${adminName}.`;
  }

  return {
    id: Date.now(),
    date: dateStr,
    title: `Status Updated: ${toStatus}`,
    description,
    status: toStatus,
  };
}

// ============================================================================
// Components
// ============================================================================

/**
 * Task Card Component
 * Displays ticket information in a clean, compact card format
 */
interface TaskCardProps extends Omit<React.ComponentProps<typeof KanbanItem>, 'value' | 'children'> {
  task: Task;
  asHandle?: boolean;
  onCardClick?: (task: Task) => void;
  staffMembers?: StaffMember[];
}

function TaskCard({ task, asHandle, onCardClick, staffMembers = [], ...props }: TaskCardProps) {
  const priorityColor =
    task.priority === 'high'
      ? 'destructive'
      : task.priority === 'medium'
        ? 'primary'
        : 'secondary';

  const cardContent = (
    <div
      className="rounded-lg border bg-card p-3 shadow-sm transition-all hover:shadow-md cursor-pointer hover:border-primary/50"
      onClick={(e) => {
        e.stopPropagation();
        onCardClick?.(task);
      }}
    >
      <div className="flex flex-col gap-2.5">
        {/* Header: Title and Priority */}
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-semibold text-sm leading-tight text-foreground line-clamp-2 flex-1">
            {task.title}
          </h4>
          <Badge variant={priorityColor} className="shrink-0 text-[10px] px-1.5 h-5 uppercase tracking-wider">
            {task.priority}
          </Badge>
        </div>

        {/* Type Badge */}
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="text-[10px] px-2 h-5">
            {task.type}
          </Badge>
        </div>

        {/* Footer: Assignee and Date */}
        <div className="flex items-center justify-between text-muted-foreground text-xs pt-1 border-t">
          <div className="flex items-center gap-1.5">
            <Avatar className="size-5">
              <AvatarFallback className="text-[9px] bg-muted">
                {task.assignee?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <span className="line-clamp-1 text-[11px]">{task.assignee || 'Unassigned'}</span>
          </div>
          {task.dueDate && (
            <div className="flex items-center gap-1 text-[10px]">
              <Calendar className="size-3" />
              <span>{task.dueDate}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <KanbanItem value={task.id} {...props}>
      {asHandle ? (
        <KanbanItemHandle className="cursor-grab active:cursor-grabbing">
          {cardContent}
        </KanbanItemHandle>
      ) : (
        cardContent
      )}
    </KanbanItem>
  );
}

/**
 * Ticket Edit Sheet Component
 * Simplified, professional interface for editing ticket details
 */
interface TicketEditSheetProps {
  ticket: Ticket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (ticketId: number, updates: Partial<Ticket>) => void;
  onRefresh: () => Promise<void>;
  staffMembers: StaffMember[];
}

function TicketEditSheet({
  ticket,
  open,
  onOpenChange,
  onUpdate,
  onRefresh,
  staffMembers,
}: TicketEditSheetProps) {
  const [localStatus, setLocalStatus] = React.useState<Ticket['status']>('Open');
  const [localAssignee, setLocalAssignee] = React.useState('Unassigned');
  const [comment, setComment] = React.useState('');

  // Reset state when ticket changes
  React.useEffect(() => {
    if (ticket) {
      setLocalStatus(ticket.status);
      // Use assignedToId from ticket if available, otherwise 'Unassigned'
      const assignedId = (ticket as any).assignedToId || 'Unassigned';
      setLocalAssignee(assignedId);
      setComment('');
    }
  }, [ticket]);

  if (!ticket) return null;

  const handleSave = async () => {
    const updates: Partial<Ticket> = {
      status: localStatus,
    };

    // Add assignedToId to updates
    (updates as any).assignedToId = localAssignee;

    // Add comment if provided
    if (comment.trim()) {
      const newTimelineEvent: TicketTimelineEvent = {
        id: Date.now(),
        date: formatDate(new Date()),
        title: 'Comment Added',
        description: comment.trim(),
        status: localStatus,
      };
      updates.timeline = [...(ticket.timeline || []), newTimelineEvent];
    }

    try {
      await onUpdate(ticket.id, updates);
      toastSuccess(`Ticket #${ticket.id} updated successfully`);
      setComment(''); // Clear comment after saving
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving ticket:', error);
      toastError('Failed to update ticket');
    }
  };

  const handleAddComment = async () => {
    if (!comment.trim()) return;

    const stringId = (ticket as any)._stringId;
    if (!stringId) {
      toastError('Ticket ID not found');
      return;
    }

    try {
      // First, update status and assignment if they've changed
      // This ensures status changes are saved even when just adding a comment
      const statusChanged = localStatus !== ticket.status;
      const assigneeChanged = localAssignee !== ((ticket as any).assignedToId || 'Unassigned');
      
      if (statusChanged || assigneeChanged) {
        // Map status to TicketStatus enum
        let status: TicketStatus | undefined;
        if (localStatus) {
          switch (localStatus) {
            case 'Open':
              status = TicketStatus.OPEN;
              break;
            case 'In Progress':
              status = TicketStatus.IN_PROGRESS;
              break;
            case 'Resolved':
              status = TicketStatus.RESOLVED;
              break;
          }
        }

        const assignedToId = localAssignee === 'Unassigned' ? null : localAssignee;

        const updateResult = await updateTicket({
          ticketId: stringId,
          status,
          assignedToId,
        });

        if (!updateResult.ok) {
          toastError(updateResult.message || 'Failed to update ticket status');
          return;
        }
      }

      // Then add the comment
      const result = await createComment({
        ticketId: stringId,
        content: comment.trim(),
        isInternal: false,
      });

      if (!result.ok) {
        toastError(result.message);
        return;
      }

      // Refresh the ticket list
      await onRefresh();

      toastSuccess('Comment added' + (statusChanged || assigneeChanged ? ' and ticket updated' : ''));
      setComment('');
    } catch (error) {
      console.error('Error adding comment:', error);
      toastError('Failed to add comment');
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-[600px] p-0 flex flex-col h-full">
        <SheetHeader className="px-6 py-4 border-b shrink-0">
          <SheetTitle className="text-xl">
            Ticket #{ticket.id}
          </SheetTitle>
          <div className="text-sm text-muted-foreground mt-1">
            {ticket.type} • {ticket.date}
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6 py-4 min-h-0">
          <div className="space-y-6">
            {/* Ticket Details */}
            <div>
              <h3 className="font-semibold text-base mb-2">{ticket.title}</h3>
              <div className="p-4 rounded-lg bg-muted/30 border text-sm leading-relaxed">
                {ticket.description || 'No description provided.'}
              </div>
            </div>

            {/* Status Change - Prominent Position */}
            <div className="space-y-2 p-4 rounded-lg bg-primary/5 border-2 border-primary/20">
              <Label className="text-sm font-semibold flex items-center gap-2">
                Update Status
              </Label>
              <Select value={localStatus} onValueChange={(v: Ticket['status']) => setLocalStatus(v)}>
                <SelectTrigger className="w-full h-11 text-base font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Open">Open Queue</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Change the ticket status to track progress
              </p>
            </div>

            {/* Assignment */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Assign To</Label>
              <Combobox
                options={[
                  { value: 'Unassigned', label: 'Unassigned', searchText: 'Unassigned' },
                  ...staffMembers
                    .sort((a, b) => a.currentWorkload - b.currentWorkload)
                    .map((staff) => ({
                      value: staff.id,
                      label: `${staff.name} - ${staff.role} (${staff.openTickets} open)`,
                      searchText: `${staff.name} ${staff.email} ${staff.role} ${staff.department}`,
                    })),
                ]}
                value={localAssignee}
                onValueChange={setLocalAssignee}
                placeholder="Select or search for staff member"
                searchPlaceholder="Search by name, email, role, or department..."
                emptyMessage="No staff members found"
              />
            </div>

            {/* Timeline */}
            <div className="space-y-4">
              <Label className="text-sm font-medium flex items-center gap-2">
                <MessageSquare className="size-4" />
                Activity Timeline
              </Label>
              <div className="space-y-3 pl-2">
                {ticket.timeline?.map((event, i) => (
                  <div key={`timeline-${event.id}-${i}`} className="flex gap-3 text-sm relative">
                    {i !== (ticket.timeline?.length || 0) - 1 && (
                      <div className="absolute left-[11px] top-6 bottom-[-12px] w-px bg-border" />
                    )}
                    <Avatar className="size-6 mt-0.5  shrink-0">
                      <AvatarFallback className="text-[9px]">Sys</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 pb-2">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-medium text-xs">{event.title}</span>
                        <span className="text-[10px] text-muted-foreground">{event.date}</span>
                      </div>
                      <p className="text-muted-foreground text-xs">{event.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Add Comment */}
            <div className="space-y-2 pt-2 border-t">
              <Label className="text-sm font-medium">Add Comment</Label>
              <div className="space-y-2">
                <Textarea
                  placeholder="Add a comment or update..."
                  className="min-h-[80px] resize-none"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAddComment}
                  disabled={!comment.trim()}
                  className="w-full"
                >
                  <Send className="size-3 mr-2" />
                  Post Comment
                </Button>
              </div>
            </div>
          </div>
        </ScrollArea>

        <SheetFooter className="px-6 py-4 border-t bg-background shrink-0 sticky bottom-0 z-10">
          <SheetClose asChild>
            <Button variant="outline">Cancel</Button>
          </SheetClose>
          <Button onClick={handleSave}>Save Changes</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Create Ticket Sheet Component
 * Simplified form for creating new tickets with student selection
 */
interface CreateTicketSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (ticket: TicketFormData) => void;
  staffMembers: StaffMember[];
  students: Student[];
}

function CreateTicketSheet({
  open,
  onOpenChange,
  onCreate,
  staffMembers,
  students,
}: CreateTicketSheetProps) {
  const [formData, setFormData] = React.useState<TicketFormData>({
    title: '',
    description: '',
    type: 'Technical Issue',
    priority: 'medium',
    department: 'it',
    assignee: 'Unassigned',
    studentId: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) {
      toastError('Please fill in all required fields');
      return;
    }
    if (!formData.studentId) {
      toastError('Please select a student');
      return;
    }
    await onCreate(formData);
    setFormData({
      title: '',
      description: '',
      type: 'Technical Issue',
      priority: 'medium',
      department: 'it',
      assignee: 'Unassigned',
      studentId: '',
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-[600px] p-0 flex flex-col h-full">
        <SheetHeader className="px-6 py-4 border-b shrink-0">
          <SheetTitle className="text-xl">Create New Ticket</SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6 py-6 min-h-0">
          <form id="create-ticket-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="student">Student *</Label>
              <Combobox
                options={students.map((student) => ({
                  value: student.id,
                  label: `${student.displayName} - ${student.grade}${student.section ? `-${student.section}` : ''}`,
                  searchText: `${student.displayName} ${student.email} ${student.grade} ${student.section}`,
                }))}
                value={formData.studentId}
                onValueChange={(value) => setFormData({ ...formData, studentId: value })}
                placeholder="Select a student"
                searchPlaceholder="Search students by name, email, grade..."
                emptyMessage="No students found"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Enter ticket title"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the issue or request"
                className="min-h-[120px]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData({ ...formData, type: value })}
                >
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Technical Issue">Technical Issue</SelectItem>
                    <SelectItem value="Academic Inquiry">Academic Inquiry</SelectItem>
                    <SelectItem value="Administrative">Administrative</SelectItem>
                    <SelectItem value="Facilities">Facilities</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value: 'low' | 'medium' | 'high') =>
                    setFormData({ ...formData, priority: value })
                  }
                >
                  <SelectTrigger id="priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="assignee">Assign To</Label>
              <Combobox
                options={[
                  { value: 'Unassigned', label: 'Unassigned' },
                  ...staffMembers
                    .sort((a, b) => a.currentWorkload - b.currentWorkload)
                    .map((staff) => ({
                      value: staff.id,
                      label: `${staff.name} - ${staff.role}`,
                      searchText: `${staff.name} ${staff.email} ${staff.role} ${staff.department}`,
                    })),
                ]}
                value={formData.assignee}
                onValueChange={(value) => setFormData({ ...formData, assignee: value })}
                placeholder="Select staff member"
                searchPlaceholder="Search staff by name, email, role..."
                emptyMessage="No staff members found"
              />
            </div>
          </form>
        </ScrollArea>

        <SheetFooter className="px-6 py-4 border-t bg-background shrink-0 sticky bottom-0 z-10">
          <SheetClose asChild>
            <Button type="button" variant="outline">Cancel</Button>
          </SheetClose>
          <Button
            type="submit"
            form="create-ticket-form"
          >
            Create Ticket
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// ============================================================================
// Main Page Component
// ============================================================================

export default function AdminTicketsKanbanPage() {
  const [mounted, setMounted] = React.useState(false);
  const [allTickets, setAllTickets] = React.useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = React.useState<Ticket | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [createSheetOpen, setCreateSheetOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [students, setStudents] = React.useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = React.useState(true);
  const [staffMembers, setStaffMembers] = React.useState<StaffMember[]>([]);
  const [loadingStaff, setLoadingStaff] = React.useState(true);

  // View and Display
  const [viewMode, setViewMode] = React.useState<'kanban' | 'table'>('kanban');
  const [itemsPerColumn, setItemsPerColumn] = React.useState(10);
  const [expandedColumns, setExpandedColumns] = React.useState<Set<string>>(new Set());

  // Table state
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: 'date', desc: true }, // Sort by date descending by default
  ]);
  const [tablePageSize, setTablePageSize] = React.useState(25);

  // Filters
  const [searchQuery, setSearchQuery] = React.useState('');
  const [priorityFilter, setPriorityFilter] = React.useState<string>('all');
  const [typeFilter, setTypeFilter] = React.useState<string>('all');
  const [statusFilter, setStatusFilter] = React.useState<string>('all'); // 'all', 'active' (open+in progress), 'open', 'inProgress', 'resolved'
  const [dateFilter, setDateFilter] = React.useState<string>('all'); // 'all', 'today', 'week', 'month', 'stale'

  // Bulk Actions
  const [selectedTickets, setSelectedTickets] = React.useState<Set<string>>(new Set());
  const [showArchiveDialog, setShowArchiveDialog] = React.useState(false);
  const [showBulkAssignDialog, setShowBulkAssignDialog] = React.useState(false);
  const [bulkAssignStaffId, setBulkAssignStaffId] = React.useState<string>('');
  const [isProcessingBulk, setIsProcessingBulk] = React.useState(false);

  // Derived State: Filtered Tickets
  const filteredTickets = React.useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    const staleThreshold = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000); // 7 days for stale

    return allTickets.filter((ticket) => {
      const task = ticketToTask(ticket);
      const ticketDate = (ticket as any)._createdAt ? new Date((ticket as any)._createdAt) : new Date();

      // Search filter
      const matchesSearch =
        ticket.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(ticket.id).includes(searchQuery) ||
        ticket.description?.toLowerCase().includes(searchQuery.toLowerCase());

      // Priority filter
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;

      // Type filter
      const matchesType = typeFilter === 'all' || ticket.type === typeFilter;

      // Status filter - SKIP in Kanban view since it shows all columns
      let matchesStatus = true;
      if (viewMode === 'table') {
        if (statusFilter === 'active') {
          matchesStatus = ticket.status === 'Open' || ticket.status === 'In Progress';
        } else if (statusFilter === 'open') {
          matchesStatus = ticket.status === 'Open';
        } else if (statusFilter === 'inProgress') {
          matchesStatus = ticket.status === 'In Progress';
        } else if (statusFilter === 'resolved') {
          matchesStatus = ticket.status === 'Resolved';
        }
      }
      // In kanban view, show all statuses since they appear in separate columns

      // Date filter
      let matchesDate = true;
      if (dateFilter === 'today') {
        matchesDate = ticketDate >= today;
      } else if (dateFilter === 'week') {
        matchesDate = ticketDate >= weekAgo;
      } else if (dateFilter === 'month') {
        matchesDate = ticketDate >= monthAgo;
      } else if (dateFilter === 'stale') {
        // Stale = open or in progress tickets older than 7 days
        matchesDate = ticketDate < staleThreshold && (ticket.status === 'Open' || ticket.status === 'In Progress');
      }
      // 'all' matches everything

      return matchesSearch && matchesPriority && matchesType && matchesStatus && matchesDate;
    });
  }, [allTickets, searchQuery, priorityFilter, typeFilter, statusFilter, dateFilter, viewMode]);

  // Columns State based on filtered tickets
  const columns = React.useMemo(() => {
    const cols: Record<string, Task[]> = { open: [], inProgress: [], resolved: [] };

    filteredTickets.forEach((ticket) => {
      const task = ticketToTask(ticket);
      const colId = getTicketColumn(ticket.status);
      if (cols[colId]) {
        cols[colId].push(task);
      }
    });
    return cols;
  }, [filteredTickets]);

  // Paginated columns for Kanban view
  const paginatedColumns = React.useMemo(() => {
    const paginated: Record<string, { visible: Task[]; hidden: number }> = {
      open: { visible: [], hidden: 0 },
      inProgress: { visible: [], hidden: 0 },
      resolved: { visible: [], hidden: 0 },
    };

    Object.entries(columns).forEach(([colId, tasks]) => {
      const isExpanded = expandedColumns.has(colId);
      const limit = isExpanded ? Infinity : itemsPerColumn;
      paginated[colId] = {
        visible: tasks.slice(0, limit),
        hidden: Math.max(0, tasks.length - limit),
      };
    });

    return paginated;
  }, [columns, itemsPerColumn, expandedColumns]);

  const toggleColumnExpansion = (colId: string) => {
    setExpandedColumns((prev) => {
      const next = new Set(prev);
      if (next.has(colId)) {
        next.delete(colId);
      } else {
        next.add(colId);
      }
      return next;
    });
  };

  // Table columns definition
  const tableColumns = React.useMemo<ColumnDef<Ticket>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => {
        const rows = table.getFilteredRowModel().rows;
        const allIds = rows.map((row) => (row.original as any)._stringId).filter(Boolean);
        const selectedCount = allIds.filter((id) => selectedTickets.has(id)).length;
        const allSelected = rows.length > 0 && selectedCount === rows.length;
        const someSelected = selectedCount > 0 && selectedCount < rows.length;
        
        return (
          <Checkbox
            checked={allSelected}
            ref={(el) => {
              if (el) {
                (el as any).indeterminate = someSelected;
              }
            }}
            onCheckedChange={(checked) => handleSelectAll(!!checked)}
            aria-label="Select all"
            className="translate-y-[2px]"
          />
        );
      },
      cell: ({ row }) => {
        const stringId = (row.original as any)._stringId;
        return (
          <Checkbox
            checked={selectedTickets.has(stringId)}
            onCheckedChange={(checked) => handleSelectTicket(stringId, !!checked)}
            aria-label="Select row"
            className="translate-y-[2px]"
            onClick={(e) => e.stopPropagation()}
          />
        );
      },
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: 'id',
      header: 'ID',
      cell: ({ row }) => <div className="font-medium">#{row.original.id}</div>,
      enableSorting: false,
    },
    {
      accessorKey: 'title',
      header: 'Title',
      cell: ({ row }) => {
        const ticket = row.original;
        return (
          <div className="max-w-[300px]">
            <div className="font-medium truncate">{ticket.title}</div>
            <div className="text-xs text-muted-foreground truncate mt-0.5">
              {ticket.description}
            </div>
          </div>
        );
      },
      enableSorting: false,
    },
    {
      accessorKey: 'type',
      header: 'Type',
      cell: ({ row }) => (
        <Badge variant="outline" className="text-xs">
          {row.original.type}
        </Badge>
      ),
      enableSorting: false,
    },
    {
      accessorKey: 'priority',
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 -ml-3"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Priority
          <ArrowUpDown className="ml-2 h-3 w-3" />
        </Button>
      ),
      cell: ({ row }) => {
        const task = ticketToTask(row.original);
        return (
          <Badge
            variant={
              task.priority === 'high'
                ? 'destructive'
                : task.priority === 'medium'
                  ? 'primary'
                  : 'secondary'
            }
            className="text-xs uppercase"
          >
            {task.priority}
          </Badge>
        );
      },
      sortingFn: (rowA, rowB) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const taskA = ticketToTask(rowA.original);
        const taskB = ticketToTask(rowB.original);
        return priorityOrder[taskA.priority] - priorityOrder[taskB.priority];
      },
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 -ml-3"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Status
          <ArrowUpDown className="ml-2 h-3 w-3" />
        </Button>
      ),
      cell: ({ row }) => {
        const ticket = row.original;
        return (
          <Badge
            variant={
              ticket.status === 'Resolved'
                ? 'success'
                : ticket.status === 'In Progress'
                  ? 'secondary'
                  : 'destructive'
            }
            className="text-xs"
          >
            {ticket.status}
          </Badge>
        );
      },
      sortingFn: (rowA, rowB) => {
        // Sort by status order: Open (0), In Progress (1), Resolved (2)
        const statusOrder: Record<string, number> = {
          'Open': 0,
          'In Progress': 1,
          'Resolved': 2,
        };
        const statusA = statusOrder[rowA.original.status] ?? 0;
        const statusB = statusOrder[rowB.original.status] ?? 0;
        return statusA - statusB;
      },
    },
    {
      accessorKey: 'assignedTo',
      header: 'Assigned To',
      cell: ({ row }) => {
        const ticket = row.original;
        const assignedStaff = staffMembers.find(
          (s) => s.id === (ticket as any).assignedToId
        );
        return assignedStaff ? (
          <span className="text-sm font-medium">{assignedStaff.name}</span>
        ) : (
          <span className="text-sm text-muted-foreground">Unassigned</span>
        );
      },
      enableSorting: false,
    },
    {
      accessorKey: 'date',
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 -ml-3"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Created
          <ArrowUpDown className="ml-2 h-3 w-3" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="text-sm text-muted-foreground">{row.original.date}</div>
      ),
      sortingFn: (rowA, rowB) => {
        // Sort by the actual date value from the ticket's createdAt
        const ticketA = rowA.original as any;
        const ticketB = rowB.original as any;
        const dateA = ticketA._createdAt ? (ticketA._createdAt instanceof Date ? ticketA._createdAt.getTime() : new Date(ticketA._createdAt).getTime()) : 0;
        const dateB = ticketB._createdAt ? (ticketB._createdAt instanceof Date ? ticketB._createdAt.getTime() : new Date(ticketB._createdAt).getTime()) : 0;
        return dateA - dateB;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const task = ticketToTask(row.original);
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleCardClick(task);
            }}
          >
            View
          </Button>
        );
      },
      enableSorting: false,
    },
  ], [staffMembers, selectedTickets]);

  // Table instance
  const table = useReactTable({
    data: filteredTickets,
    columns: tableColumns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: tablePageSize,
      },
    },
  });

  // Fetch tickets from database
  React.useEffect(() => {
    const fetchTickets = async () => {
      try {
        setLoading(true);
        const dbTickets = await getTickets();
        const mappedTickets = dbTickets.map(mapDbTicketToUITicket);
        setAllTickets(mappedTickets);
      } catch (error) {
        console.error('Error fetching tickets:', error);
        toastError('Failed to load tickets');
      } finally {
        setLoading(false);
        setMounted(true);
      }
    };

    fetchTickets();
  }, []);

  // Fetch students from database
  React.useEffect(() => {
    const fetchStudents = async () => {
      try {
        setLoadingStudents(true);
        const studentsData = await getAllStudents();
        setStudents(studentsData);
      } catch (error) {
        console.error('Error fetching students:', error);
        toastError('Failed to load students');
      } finally {
        setLoadingStudents(false);
      }
    };

    fetchStudents();
  }, []);

  // Fetch staff from database
  React.useEffect(() => {
    const fetchStaff = async () => {
      try {
        setLoadingStaff(true);
        const staffData = await getStaffForAssignment();
        setStaffMembers(staffData);
      } catch (error) {
        console.error('Error fetching staff:', error);
        toastError('Failed to load staff members');
      } finally {
        setLoadingStaff(false);
      }
    };

    fetchStaff();
  }, []);

  /**
   * Handles drag-and-drop column changes
   * Automatically adds comments when status changes
   */
  const handleMove = React.useCallback(
    (event: KanbanMoveEvent) => {
      const { activeContainer, overContainer } = event;

      // Only process if moving between different columns
      if (activeContainer === overContainer) return;

      const fromStatus = getColumnStatus(activeContainer);
      const toStatus = getColumnStatus(overContainer);

      // Find the ticket that was moved
      const taskId = event.event.active.id as string;
      const ticket = allTickets.find((t) => String(t.id) === taskId);

      if (!ticket) return;

      // Create automatic comment for status change
      const statusComment = createStatusChangeComment(fromStatus, toStatus);

      // Update ticket with new status and comment
      setAllTickets((prev) =>
        prev.map((t) => {
          if (t.id === ticket.id) {
            return {
              ...t,
              status: toStatus,
              timeline: [...(t.timeline || []), statusComment],
            };
          }
          return t;
        })
      );

      // Show toast notification
      toastSuccess(
        `Ticket #${ticket.id} moved from ${getColumnName(activeContainer)} to ${getColumnName(overContainer)}`
      );
    },
    [allTickets]
  );

  /**
   * Handles manual column changes (fallback)
   */
  const handleColumnChange = (newColumns: Record<string, Task[]>) => {
    const updatedTickets = [...allTickets];

    Object.entries(newColumns).forEach(([colId, tasks]) => {
      const statusForCol = getColumnStatus(colId);
      tasks.forEach((task) => {
        const ticketIndex = updatedTickets.findIndex((t) => t.id === task.ticketId);
        if (ticketIndex > -1) {
          const oldStatus = updatedTickets[ticketIndex].status;
          if (updatedTickets[ticketIndex].status !== statusForCol) {
            // Add automatic comment
            const statusComment = createStatusChangeComment(oldStatus, statusForCol);
            updatedTickets[ticketIndex] = {
              ...updatedTickets[ticketIndex],
              status: statusForCol,
              timeline: [...(updatedTickets[ticketIndex].timeline || []), statusComment],
            };
          }
        }
      });
    });

    setAllTickets(updatedTickets);
  };

  const handleCardClick = (task: Task) => {
    const ticket = allTickets.find((t) => t.id === task.ticketId);
    if (ticket) {
      setSelectedTicket(ticket);
      setSheetOpen(true);
    }
  };

  const refreshTickets = async () => {
    try {
      const refreshedTickets = await getTickets();
      const mappedTickets = refreshedTickets.map(mapDbTicketToUITicket);
      setAllTickets(mappedTickets);

      // Update selected ticket if sheet is open
      if (selectedTicket) {
        const stringId = (selectedTicket as any)._stringId;
        if (stringId) {
          const updatedTicket = mappedTickets.find((t: any) => t._stringId === stringId);
          if (updatedTicket) {
            setSelectedTicket(updatedTicket);
          }
        }
      }
    } catch (error) {
      console.error('Error refreshing tickets:', error);
      toastError('Failed to refresh tickets');
    }
  };

  const handleTicketUpdate = async (ticketId: number, updates: Partial<Ticket>) => {
    // Find the original ticket to get the string ID
    const originalTicket = allTickets.find((t) => t.id === ticketId);
    if (!originalTicket) {
      toastError('Ticket not found');
      return;
    }

    // Get the string ID from the ticket
    const stringId = (originalTicket as any)._stringId;
    if (!stringId) {
      toastError('Ticket ID not found');
      return;
    }

    try {
      // Map status to TicketStatus enum
      let status: TicketStatus | undefined;
      if (updates.status) {
        switch (updates.status) {
          case 'Open':
            status = TicketStatus.OPEN;
            break;
          case 'In Progress':
            status = TicketStatus.IN_PROGRESS;
            break;
          case 'Resolved':
            status = TicketStatus.RESOLVED;
            break;
        }
      }

      // Get assignedToId from updates if available
      const assignedToId = (updates as any).assignedToId;

      // Get comment from timeline if it's a new comment
      const newComment = updates.timeline && updates.timeline.length > 0
        ? updates.timeline[updates.timeline.length - 1].description
        : undefined;

      const result = await updateTicket({
        ticketId: stringId,
        status,
        assignedToId,
        comment: newComment,
      });

      if (!result.ok) {
        toastError(result.message);
        return;
      }

      // Refresh tickets
      await refreshTickets();
    } catch (error) {
      console.error('Error updating ticket:', error);
      toastError('Failed to update ticket');
    }
  };

  const handleCreateTicket = async (formData: TicketFormData) => {
    try {
      const result = await createTicket({
        title: formData.title,
        description: formData.description,
        type: formData.type,
        priority: formData.priority,
        studentId: formData.studentId,
        assignedToId: formData.assignee !== 'Unassigned' ? formData.assignee : undefined,
      });

      if (!result.ok) {
        toastError(result.message);
        return;
      }

      // Refresh tickets list
      const dbTickets = await getTickets();
      const mappedTickets = dbTickets.map(mapDbTicketToUITicket);
      setAllTickets(mappedTickets);

      toastSuccess('Ticket created successfully');
      setCreateSheetOpen(false);
    } catch (error) {
      console.error('Error creating ticket:', error);
      toastError('Failed to create ticket');
    }
  };

  // ============================================================================
  // Bulk Action Handlers
  // ============================================================================

  const handleSelectTicket = (ticketStringId: string, checked: boolean) => {
    setSelectedTickets((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(ticketStringId);
      } else {
        next.delete(ticketStringId);
      }
      return next;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = filteredTickets.map((t) => (t as any)._stringId).filter(Boolean);
      setSelectedTickets(new Set(allIds));
    } else {
      setSelectedTickets(new Set());
    }
  };

  const handleBulkClose = async () => {
    if (selectedTickets.size === 0) {
      toastError('No tickets selected');
      return;
    }

    setIsProcessingBulk(true);
    try {
      const result = await bulkUpdateTickets({
        ticketIds: Array.from(selectedTickets),
        status: TicketStatus.RESOLVED,
      });

      if (!result.ok) {
        toastError(result.message);
        return;
      }

      toastSuccess(`${result.count} ticket(s) marked as resolved`);
      setSelectedTickets(new Set());
      await refreshTickets();
    } catch (error) {
      console.error('Error bulk closing tickets:', error);
      toastError('Failed to close tickets');
    } finally {
      setIsProcessingBulk(false);
    }
  };

  const handleBulkAssign = async () => {
    if (selectedTickets.size === 0) {
      toastError('No tickets selected');
      return;
    }

    if (!bulkAssignStaffId) {
      toastError('Please select a staff member');
      return;
    }

    setIsProcessingBulk(true);
    try {
      const result = await bulkUpdateTickets({
        ticketIds: Array.from(selectedTickets),
        assignedToId: bulkAssignStaffId === 'Unassigned' ? null : bulkAssignStaffId,
      });

      if (!result.ok) {
        toastError(result.message);
        return;
      }

      toastSuccess(`${result.count} ticket(s) assigned successfully`);
      setSelectedTickets(new Set());
      setShowBulkAssignDialog(false);
      setBulkAssignStaffId('');
      await refreshTickets();
    } catch (error) {
      console.error('Error bulk assigning tickets:', error);
      toastError('Failed to assign tickets');
    } finally {
      setIsProcessingBulk(false);
    }
  };

  const handleArchiveResolved = async () => {
    setIsProcessingBulk(true);
    try {
      const result = await archiveResolvedTickets();

      if (!result.ok) {
        toastError(result.message);
        return;
      }

      toastSuccess(`${result.count} resolved ticket(s) archived`);
      setShowArchiveDialog(false);
      await refreshTickets();
    } catch (error) {
      console.error('Error archiving tickets:', error);
      toastError('Failed to archive tickets');
    } finally {
      setIsProcessingBulk(false);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setPriorityFilter('all');
    setTypeFilter('all');
    setStatusFilter('all');
    setDateFilter('all');
  };

  const hasActiveFilters = searchQuery || priorityFilter !== 'all' || typeFilter !== 'all' || (viewMode === 'table' && statusFilter !== 'all') || dateFilter !== 'all';

  if (!mounted || loading) {
    return (
      <div className="p-8 flex justify-center items-center h-full">
        <div className="text-muted-foreground">Loading Board...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden bg-background">
      {/* Header Toolbar */}
      <div className="px-6 py-4 border-b bg-background">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Help Desk Ticket Management</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {allTickets.length} total tickets • {columns.open.length} open •{' '}
              {columns.inProgress.length} in progress • {columns.resolved.length} resolved
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'kanban' | 'table')}>
              <TabsList>
                <TabsTrigger value="kanban">
                  <LayoutGrid className="size-4 mr-2" />
                  Kanban
                </TabsTrigger>
                <TabsTrigger value="table">
                  <TableIcon className="size-4 mr-2" />
                  Table
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Button onClick={() => setCreateSheetOpen(true)} size="sm">
              <Plus className="size-4 mr-2" />
              New Ticket
            </Button>
          </div>
        </div>

        {/* Filters Row 1 */}
        <div className="flex items-center gap-3 mt-4 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tickets..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Status Filter - Only show in Table view */}
          {viewMode === 'table' && (
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px] text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All Status</SelectItem>
                <SelectItem value="active" className="text-xs">Active (Open + In Progress)</SelectItem>
                <SelectItem value="open" className="text-xs">Open Only</SelectItem>
                <SelectItem value="inProgress" className="text-xs">In Progress Only</SelectItem>
                <SelectItem value="resolved" className="text-xs">Resolved Only</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[130px] text-xs">
              <Filter className="mr-2 h-3 w-3 text-muted-foreground" />
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All Priority</SelectItem>
              <SelectItem value="high" className="text-xs">High</SelectItem>
              <SelectItem value="medium" className="text-xs">Medium</SelectItem>
              <SelectItem value="low" className="text-xs">Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[150px] text-xs">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All Types</SelectItem>
              <SelectItem value="Technical Issue" className="text-xs">Technical Issue</SelectItem>
              <SelectItem value="Academic Inquiry" className="text-xs">Academic Inquiry</SelectItem>
              <SelectItem value="Administrative" className="text-xs">Administrative</SelectItem>
              <SelectItem value="Facilities" className="text-xs">Facilities</SelectItem>
            </SelectContent>
          </Select>

          {/* Date Filter */}
          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="w-[130px] text-xs">
              <CalendarDays className="mr-2 h-3 w-3 text-muted-foreground" />
              <SelectValue placeholder="Date" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All Time</SelectItem>
              <SelectItem value="today" className="text-xs">Today</SelectItem>
              <SelectItem value="week" className="text-xs">This Week</SelectItem>
              <SelectItem value="month" className="text-xs">This Month</SelectItem>
              <SelectItem value="stale" className="text-xs">Stale (7+ days)</SelectItem>
            </SelectContent>
          </Select>

          {viewMode === 'kanban' && (
            <Select
              value={String(itemsPerColumn)}
              onValueChange={(v) => setItemsPerColumn(Number(v))}
            >
              <SelectTrigger className="w-[130px] text-xs">
                <SelectValue placeholder="Items per column" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5" className="text-xs">5 per column</SelectItem>
                <SelectItem value="10" className="text-xs">10 per column</SelectItem>
                <SelectItem value="20" className="text-xs">20 per column</SelectItem>
                <SelectItem value="50" className="text-xs">50 per column</SelectItem>
                <SelectItem value="100" className="text-xs">100 per column</SelectItem>
              </SelectContent>
            </Select>
          )}

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 px-2 text-xs">
              <X className="h-3 w-3 mr-1" />
              Clear
            </Button>
          )}
        </div>

        {/* Bulk Actions Row */}
        <div className="flex items-center gap-3 mt-3 flex-wrap">
          {/* Selection indicator */}
          {selectedTickets.size > 0 && (
            <div className="flex items-center gap-2 bg-primary/10 px-3 py-1.5 rounded-md">
              <CheckSquare className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">{selectedTickets.size} selected</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 ml-1"
                onClick={() => setSelectedTickets(new Set())}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}

          {/* Bulk action buttons */}
          {selectedTickets.size > 0 && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={handleBulkClose}
                disabled={isProcessingBulk}
              >
                <CheckSquare className="h-3 w-3 mr-1" />
                Mark Resolved
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setShowBulkAssignDialog(true)}
                disabled={isProcessingBulk}
              >
                <UserPlus className="h-3 w-3 mr-1" />
                Assign To...
              </Button>
            </>
          )}

          {/* Resolved tickets actions - always visible when there are resolved tickets */}
          {columns.resolved.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50 ml-auto"
              onClick={() => setShowArchiveDialog(true)}
              disabled={isProcessingBulk}
            >
              <Archive className="h-3 w-3 mr-1" />
              Clear Resolved ({columns.resolved.length})
            </Button>
          )}
        </div>
      </div>

      {/* Content Area - Kanban or Table */}
      {viewMode === 'kanban' ? (
        <div className="flex-1 overflow-hidden p-6">
          <Kanban
            value={columns}
            onValueChange={handleColumnChange}
            onMove={handleMove}
            getItemValue={(item) => item.id}
          >
            <KanbanBoard className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full">
              {Object.entries(columns).map(([colId, tasks]) => {
                const paginated = paginatedColumns[colId];
                const isExpanded = expandedColumns.has(colId);

                return (
                  <KanbanColumn
                    key={colId}
                    value={colId}
                    className="flex flex-col h-full rounded-lg border bg-muted/20"
                  >
                    {/* Column Header */}
                    <div className="p-4 border-b bg-background/80 backdrop-blur-sm flex items-center justify-between rounded-t-lg">
                      <div className="flex items-center gap-2">
                        <div
                          className={`size-2 rounded-full ${colId === 'open'
                              ? 'bg-slate-400'
                              : colId === 'inProgress'
                                ? 'bg-blue-500'
                                : 'bg-green-500'
                            }`}
                        />
                        <span className="font-semibold text-sm">{COLUMNS[colId as ColumnId]}</span>
                        <Badge variant="outline" className="ml-1 text-xs font-normal h-5 px-1.5">
                          {tasks.length}
                        </Badge>
                        {paginated.hidden > 0 && (
                          <span className="text-xs text-muted-foreground">
                            ({paginated.hidden} hidden)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {paginated.hidden > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => toggleColumnExpansion(colId)}
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="h-3 w-3 mr-1" />
                                Collapse
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-3 w-3 mr-1" />
                                Show {paginated.hidden} more
                              </>
                            )}
                          </Button>
                        )}
                        <KanbanColumnHandle asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <GripVertical className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </KanbanColumnHandle>
                      </div>
                    </div>

                    {/* Tasks Area */}
                    <KanbanColumnContent
                      value={colId}
                      className="flex-1 p-3 gap-3 overflow-y-auto min-h-[200px]"
                    >
                      {paginated.visible.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          asHandle
                          onCardClick={handleCardClick}
                          staffMembers={staffMembers}
                        />
                      ))}
                      {tasks.length === 0 && (
                        <div className="h-24 border border-dashed rounded-md flex items-center justify-center text-muted-foreground text-xs">
                          No tickets
                        </div>
                      )}
                    </KanbanColumnContent>
                  </KanbanColumn>
                );
              })}
            </KanbanBoard>
            <KanbanOverlay>
              <div className="size-full rounded-md bg-primary/10 border-2 border-primary/50" />
            </KanbanOverlay>
          </Kanban>
        </div>
      ) : (
        <div className="flex-1 overflow-hidden flex flex-col p-6">
          <div className="border rounded-lg flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-auto">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead key={header.id} className="whitespace-nowrap">
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => {
                      const stringId = (row.original as any)._stringId;
                      const isSelected = selectedTickets.has(stringId);
                      return (
                        <TableRow
                          key={row.id}
                          data-state={isSelected ? 'selected' : undefined}
                          className={`cursor-pointer transition-colors ${
                            isSelected 
                              ? 'bg-primary/10 hover:bg-primary/15  ring-primary/20' 
                              : 'hover:bg-muted/50'
                          }`}
                          onClick={() => {
                            const task = ticketToTask(row.original);
                            handleCardClick(task);
                          }}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id}>
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext()
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={tableColumns.length}
                        className="h-24 text-center"
                      >
                        No tickets found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <div className="flex items-center gap-2">
                <p className="text-sm text-muted-foreground">
                  Showing{' '}
                  <span className="font-medium text-foreground">
                    {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
                  </span>{' '}
                  to{' '}
                  <span className="font-medium text-foreground">
                    {Math.min(
                      (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                      table.getFilteredRowModel().rows.length
                    )}
                  </span>{' '}
                  of{' '}
                  <span className="font-medium text-foreground">
                    {table.getFilteredRowModel().rows.length}
                  </span>{' '}
                  tickets
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={String(table.getState().pagination.pageSize)}
                  onValueChange={(value) => {
                    table.setPageSize(Number(value));
                    setTablePageSize(Number(value));
                  }}
                >
                  <SelectTrigger className="h-8 w-[120px] text-xs">
                    <SelectValue className="text-xs" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10" className="text-xs">10 entries</SelectItem>
                    <SelectItem value="25" className="text-xs">25 entries</SelectItem>
                    <SelectItem value="50" className="text-xs">50 entries</SelectItem>
                    <SelectItem value="100" className="text-xs">100 entries</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => table.setPageIndex(0)}
                    disabled={!table.getCanPreviousPage()}
                  >
                    <span className="sr-only">Go to first page</span>
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                  >
                    <span className="sr-only">Go to previous page</span>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center justify-center text-sm font-medium min-w-[60px]">
                    {table.getState().pagination.pageIndex + 1} / {table.getPageCount() || 1}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                  >
                    <span className="sr-only">Go to next page</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                    disabled={!table.getCanNextPage()}
                  >
                    <span className="sr-only">Go to last page</span>
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Sheet */}
      <TicketEditSheet
        ticket={selectedTicket}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onUpdate={handleTicketUpdate}
        onRefresh={refreshTickets}
        staffMembers={staffMembers}
      />

      {/* Create Sheet */}
      <CreateTicketSheet
        open={createSheetOpen}
        onOpenChange={setCreateSheetOpen}
        onCreate={handleCreateTicket}
        staffMembers={staffMembers}
        students={students}
      />

      {/* Archive Resolved Tickets Dialog */}
      <Dialog open={showArchiveDialog} onOpenChange={setShowArchiveDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Clear Resolved Tickets</DialogTitle>
            <DialogDescription>
              This will archive all resolved tickets. They will be marked as archived in the system history and hidden from the main view.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-zinc-500">Tickets to archive:</div>
                <div className="font-semibold text-orange-600">{columns.resolved.length}</div>
                <div className="text-zinc-500">Status:</div>
                <div>Resolved</div>
                <div className="text-zinc-500">Action:</div>
                <div>Archive & Hide</div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowArchiveDialog(false);
              }}
              disabled={isProcessingBulk}
            >
              Keep Tickets
            </Button>
            <Button
              variant="destructive"
              onClick={handleArchiveResolved}
              disabled={isProcessingBulk}
            >
              {isProcessingBulk ? 'Archiving...' : 'Archive All'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Assign Dialog */}
      <AlertDialog open={showBulkAssignDialog} onOpenChange={setShowBulkAssignDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Assign {selectedTickets.size} Ticket(s)</AlertDialogTitle>
            <AlertDialogDescription>
              Select a staff member to assign the selected tickets to.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Select value={bulkAssignStaffId} onValueChange={setBulkAssignStaffId}>
              <SelectTrigger>
                <SelectValue placeholder="Select staff member" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Unassigned">Unassigned</SelectItem>
                {staffMembers
                  .sort((a, b) => a.currentWorkload - b.currentWorkload)
                  .map((staff) => (
                    <SelectItem key={staff.id} value={staff.id}>
                      {staff.name} - {staff.role} ({staff.openTickets} open)
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel 
              disabled={isProcessingBulk}
              onClick={() => {
                setBulkAssignStaffId('');
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkAssign}
              disabled={isProcessingBulk || !bulkAssignStaffId}
            >
              {isProcessingBulk ? 'Assigning...' : 'Assign'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
