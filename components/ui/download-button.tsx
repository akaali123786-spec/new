"use client";

import React from "react";
import { Download } from "lucide-react";
import { Button, ButtonProps } from "@/components/ui/button";

interface DownloadButtonProps extends Omit<ButtonProps, "onClick"> {
  onDownload?: () => Promise<void> | void;
  fileId?: string;
  filename?: string;
}

export function DownloadButton({
  onDownload,
  fileId,
  attachmentId,
  filename,
  url,
  variant = "outline",
  size = "sm",
  ...props
}: DownloadButtonProps & { url?: string; attachmentId?: string }) {
  const handleDownload = async () => {
    if (onDownload) {
      await onDownload();
      return;
    }

    // If attachmentId is provided, fetch file from API (auto-downloads)
    if (attachmentId) {
      try {
        const response = await fetch(`/api/aws/s3/attachments/${attachmentId}`);
        if (!response.ok) throw new Error("Failed to download attachment");
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename || "download";
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        return;
      } catch (error) {
        console.error("Error downloading file:", error);
        throw error;
      }
    }

    // If URL is provided, use it directly
    if (url) {
      try {
        const link = document.createElement("a");
        link.href = url;
        link.download = filename || "download";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      } catch (error) {
        console.error("Error downloading file:", error);
        throw error;
      }
    }

    // If fileId is provided, fetch and download the file (legacy support)
    if (fileId) {
      try {
        const response = await fetch(`/api/aws/s3/attachments/${fileId}`);
        if (!response.ok) throw new Error("Failed to download");
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = filename || "download";
        link.click();
        window.URL.revokeObjectURL(blobUrl);
      } catch (error) {
        console.error("Error downloading file:", error);
        throw error;
      }
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleDownload}
      {...props}
    >
      <Download className="h-4 w-4" />
    </Button>
  );
}

