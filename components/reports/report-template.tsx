"use client";

import { ReactNode } from "react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface ReportTemplateProps {
  title: string;
  subtitle?: string;
  summaryCards?: Array<{
    label: string;
    value: string | number;
    color?: "blue" | "green" | "orange" | "purple";
  }>;
  filters?: ReactNode;
  exportButton?: ReactNode;
  children: ReactNode;
  reportId: string;
}

export function ReportTemplate({
  title,
  subtitle,
  summaryCards,
  filters,
  exportButton,
  children,
  reportId,
}: ReportTemplateProps) {
  const now = new Date();
  const generatedAt = format(now, "MMM dd, yyyy");
  const generatedTime = format(now, "hh:mm a");

  return (
    <div id={reportId} className="space-y-6">
      {/* Title, Export Button, and Generated Info */}
      <div className="space-y-2 pb-4 border-b">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-2xl font-semibold">{title}</h2>
            {subtitle && (
              <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
            )}
          </div>
          {exportButton && (
            <div className="shrink-0">
              {exportButton}
            </div>
          )}
        </div>
        <div className="text-xs text-muted-foreground">
          <p>Generated: {generatedAt} at {generatedTime}</p>
        </div>
      </div>

      {/* Filters */}
      {filters && (
        <div className="flex items-center gap-4 flex-wrap pb-4 border-b">
          {filters}
        </div>
      )}

      {/* Summary Cards - Subtle and clean - Single line layout */}
      {summaryCards && summaryCards.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {summaryCards.map((card, index) => {
            const colorSchemes = {
              blue: {
                bg: "bg-blue-50/50 dark:bg-blue-900/10",
                border: "border-blue-200/50 dark:border-blue-800/50",
                text: "text-blue-700 dark:text-blue-400",
              },
              green: {
                bg: "bg-emerald-50/50 dark:bg-emerald-900/10",
                border: "border-emerald-200/50 dark:border-emerald-800/50",
                text: "text-emerald-700 dark:text-emerald-400",
              },
              orange: {
                bg: "bg-orange-50/50 dark:bg-orange-900/10",
                border: "border-orange-200/50 dark:border-orange-800/50",
                text: "text-orange-700 dark:text-orange-400",
              },
              purple: {
                bg: "bg-purple-50/50 dark:bg-purple-900/10",
                border: "border-purple-200/50 dark:border-purple-800/50",
                text: "text-purple-700 dark:text-purple-400",
              },
            };
            const scheme = colorSchemes[card.color || "blue"];

            return (
              <div
                key={index}
                className={cn(
                  "rounded-sm border p-4 flex-1 min-w-[160px]",
                  scheme.bg,
                  scheme.border
                )}
              >
                <div className="text-2xl font-semibold mb-1">{card.value}</div>
                <div className={cn("text-xs font-medium leading-tight", scheme.text)}>
                  {card.label}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Main Content - Simple border */}
      <div className="rounded-sm border bg-background">
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

