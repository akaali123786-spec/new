"use client"

import * as Popover from "@radix-ui/react-popover"
import * as React from "react"

import { cx, focusRing } from "@/lib/utils"

// Centralized keyboard registry
type ShortcutHandler = {
  key: string
  metaKey?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
  action: () => void | Promise<void>
  disabled?: boolean
}

class KeyboardRegistry {
  private handlers: Map<string, ShortcutHandler[]> = new Map()

  register(handler: ShortcutHandler): () => void {
    const key = handler.key.toLowerCase()
    if (!this.handlers.has(key)) {
      this.handlers.set(key, [])
    }
    this.handlers.get(key)!.push(handler)

    return () => {
      const handlers = this.handlers.get(key)
      if (handlers) {
        const index = handlers.indexOf(handler)
        if (index > -1) {
          handlers.splice(index, 1)
        }
        if (handlers.length === 0) {
          this.handlers.delete(key)
        }
      }
    }
  }

  handleKeyDown(event: KeyboardEvent) {
    const key = event.key.toLowerCase()
    const handlers = this.handlers.get(key)
    if (!handlers) return

    for (const handler of handlers) {
      if (handler.disabled) continue

      // Check modifier keys match
      const metaMatch = handler.metaKey === undefined || handler.metaKey === event.metaKey
      const ctrlMatch = handler.ctrlKey === undefined || handler.ctrlKey === event.ctrlKey
      const altMatch = handler.altKey === undefined || handler.altKey === event.altKey
      const shiftMatch = handler.shiftKey === undefined || handler.shiftKey === event.shiftKey

      if (metaMatch && ctrlMatch && altMatch && shiftMatch) {
        event.preventDefault()
        event.stopPropagation()
        handler.action()
        break // Only trigger first matching handler
      }
    }
  }
}

// Global registry instance
const keyboardRegistry = new KeyboardRegistry()

// Initialize document listener once
if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => {
    keyboardRegistry.handleKeyDown(e)
  })
}

const shortcutStyles = cx(
  "hidden h-6 select-none items-center justify-center rounded-md bg-gray-800 px-2 font-mono text-xs text-gray-400 ring-1 ring-inset ring-gray-700 transition sm:flex",
)

interface CommandBarProps extends React.PropsWithChildren {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultOpen?: boolean
  disableAutoFocus?: boolean
}

const CommandBar = ({
  open = false,
  onOpenChange,
  defaultOpen = false,
  disableAutoFocus = true,
  children,
}: CommandBarProps) => {
  return (
    <Popover.Root
      open={open}
      onOpenChange={onOpenChange}
      defaultOpen={defaultOpen}
    >
      <Popover.Anchor
        className={cx(
          "fixed inset-x-0 bottom-8 mx-auto flex w-fit items-center",
        )}
      />
      <Popover.Portal>
        <Popover.Content
          side="top"
          sideOffset={0}
          onOpenAutoFocus={(e) => {
            if (disableAutoFocus) {
              e.preventDefault()
            }
          }}
          className={cx(
            "z-50",
            "data-[state=closed]:animate-hide",
            "data-[side=top]:animate-slideUpAndFade",
          )}
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
CommandBar.displayName = "CommandBar"

const CommandBarValue = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<"div">
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cx(
        "px-3 py-2.5 text-sm tabular-nums text-gray-300",
        className,
      )}
      {...props}
    />
  )
})
CommandBarValue.displayName = "CommandBar.Value"

const CommandBarBar = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<"div">
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cx(
        "relative flex items-center rounded-lg bg-gray-900 px-1 shadow-lg shadow-black/30 dark:ring-1 dark:ring-white/10",
        className,
      )}
      {...props}
    />
  )
})
CommandBarBar.displayName = "CommandBarBar"

const CommandBarSeparator = React.forwardRef<
  HTMLDivElement,
  Omit<React.ComponentPropsWithoutRef<"div">, "children">
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cx("h-4 w-px bg-gray-700", className)}
      {...props}
    />
  )
})
CommandBarSeparator.displayName = "CommandBar.Separator"

interface CommandProps
  extends Omit<
    React.ComponentPropsWithoutRef<"button">,
    "children" | "onClick"
  > {
  action: () => void | Promise<void>
  label: string
  shortcut: {
    shortcut: string
    label?: string
    metaKey?: boolean
    ctrlKey?: boolean
    altKey?: boolean
    shiftKey?: boolean
  }
}

const CommandBarCommand = React.forwardRef<HTMLButtonElement, CommandProps>(
  (
    {
      className,
      type = "button",
      label,
      action,
      shortcut,
      disabled,
      ...props
    }: CommandProps,
    ref,
  ) => {
    React.useEffect(() => {
      if (disabled) return

      const unregister = keyboardRegistry.register({
        key: shortcut.shortcut,
        metaKey: shortcut.metaKey,
        ctrlKey: shortcut.ctrlKey,
        altKey: shortcut.altKey,
        shiftKey: shortcut.shiftKey,
        action,
        disabled,
      })

      return unregister
    }, [action, shortcut, disabled])

    return (
      <span
        className={cx(
          "flex items-center gap-x-2 rounded-lg bg-gray-900 p-1 text-base font-medium text-gray-50 outline-none transition focus:z-10 sm:text-sm",
          "sm:last-of-type:-mr-1",
          className,
        )}
      >
        <button
          ref={ref}
          type={type}
          onClick={action}
          disabled={disabled}
          className={cx(
            // base
            "flex items-center gap-x-2 rounded-md px-1 py-1 hover:bg-gray-800",
            // focus
            "focus-visible:bg-gray-800 focus-visible:hover:bg-gray-800",
            "disabled:text-gray-500",
            focusRing,
          )}
          {...props}
        >
          <span>{label}</span>
          <span className={shortcutStyles}>
            {(() => {
              const parts: string[] = []
              if (shortcut.metaKey) {
                parts.push("⌘")
              }
              if (shortcut.ctrlKey) {
                parts.push("Ctrl+")
              }
              if (shortcut.altKey) {
                parts.push("Alt+")
              }
              if (shortcut.shiftKey) {
                parts.push("Shift+")
              }
              parts.push(shortcut.label ? shortcut.label : shortcut.shortcut)
              return parts.join("").toUpperCase()
            })()}
          </span>
        </button>
      </span>
    )
  },
)
CommandBarCommand.displayName = "CommandBar.Command"

export {
  CommandBar,
  CommandBarBar,
  CommandBarCommand,
  CommandBarSeparator,
  CommandBarValue,
}

