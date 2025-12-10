import * as React from "react"
import { cn } from "@/lib/utils"

export interface AuroraTextProps
  extends React.HTMLAttributes<HTMLSpanElement> {}

const AuroraText = React.forwardRef<HTMLSpanElement, AuroraTextProps>(
  ({ className, children, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        "bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent",
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
)
AuroraText.displayName = "AuroraText"

export { AuroraText }

