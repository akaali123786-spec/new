"use client";

import { useRouter } from "next/navigation";
import { ReactNode } from "react";

interface ClickableTableRowProps {
  href: string;
  children: ReactNode;
  className?: string;
}

export function ClickableTableRow({ 
  href, 
  children, 
  className 
}: ClickableTableRowProps) {
  const router = useRouter();
  
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    router.push(href);
  };

  return (
    <tr 
      className={`${className || ""} cursor-pointer`}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          router.push(href);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Navigate to ${href}`}
    >
      {children}
    </tr>
  );
}

