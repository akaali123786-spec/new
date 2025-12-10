type GenerateS3KeyProps = {
  ticketId?: string;
  eventId?: string;
  staffId?: string;
  studentId?: string;
  filename: string;
  attachmentId?: string;
  commentId?: string;
  historyId?: string;
  assignmentId?: string;
  resourceId?: string;
  isEventBanner?: boolean;
  isStaffPicture?: boolean;
  isStudentPicture?: boolean;
  isAdmissionFile?: boolean;
};

export const generateS3Key = ({
  ticketId,
  eventId,
  staffId,
  studentId,
  filename,
  attachmentId,
  commentId,
  historyId,
  assignmentId,
  resourceId,
  isEventBanner = false,
  isStaffPicture = false,
  isStudentPicture = false,
  isAdmissionFile = false,
}: GenerateS3KeyProps) => {
  // Split filename to separate basename and extension
  const lastDotIndex = filename.lastIndexOf(".");
  const hasExtension = lastDotIndex > 0 && lastDotIndex < filename.length - 1;
  
  let basename = hasExtension ? filename.substring(0, lastDotIndex) : filename;
  const extension = hasExtension ? filename.substring(lastDotIndex) : "";
  
  // Sanitize basename: only allow alphanumeric, underscore, and hyphen
  basename = basename.replace(/[^a-zA-Z0-9_-]/g, "_");
  
  // Rejoin basename and extension
  const sanitizedFilename = basename + extension;
  
  // Determine the path based on what the attachment is linked to
  if (isStaffPicture && staffId) {
    // Staff picture
    return `staff/${staffId}/picture/${sanitizedFilename}`;
  } else if (isStudentPicture && studentId) {
    // Student picture
    return `students/${studentId}/picture/${sanitizedFilename}`;
  } else if (isAdmissionFile && studentId && attachmentId) {
    // Admission file
    return `students/${studentId}/admission-files/${sanitizedFilename}-${attachmentId}`;
  } else if (isEventBanner && eventId) {
    // Event banner image
    return `events/${eventId}/banner/${sanitizedFilename}`;
  } else if (assignmentId && attachmentId) {
    // Attachment linked to an assignment
    return `assignments/${assignmentId}/attachments/${sanitizedFilename}-${attachmentId}`;
  } else if (resourceId && attachmentId) {
    // Attachment linked to a resource
    return `resources/${resourceId}/attachments/${sanitizedFilename}-${attachmentId}`;
  } else if (eventId && attachmentId) {
    // Attachment linked to an event
    return `events/${eventId}/attachments/${sanitizedFilename}-${attachmentId}`;
  } else if (commentId && ticketId) {
    // Attachment linked to a ticket comment
    return `tickets/${ticketId}/comments/${commentId}/${sanitizedFilename}-${attachmentId}`;
  } else if (historyId && ticketId) {
    // Attachment linked to ticket history
    return `tickets/${ticketId}/history/${historyId}/${sanitizedFilename}-${attachmentId}`;
  } else if (ticketId) {
    // Attachment linked directly to ticket
    return `tickets/${ticketId}/attachments/${sanitizedFilename}-${attachmentId}`;
  } else {
    // Fallback (should not happen in normal flow)
    return `attachments/${sanitizedFilename}-${attachmentId || ""}`;
  }
};

