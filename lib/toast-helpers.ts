import { toast } from "sonner"

const successStyle: React.CSSProperties = {
  "--normal-bg":
    "color-mix(in oklab, light-dark(var(--color-green-600), var(--color-green-400)) 10%, var(--background))",
  "--normal-text": "light-dark(var(--color-green-600), var(--color-green-400))",
  "--normal-border": "light-dark(var(--color-green-600), var(--color-green-400))",
} as React.CSSProperties

const errorStyle: React.CSSProperties = {
  "--normal-bg": "color-mix(in oklab, var(--destructive) 10%, var(--background))",
  "--normal-text": "var(--destructive)",
  "--normal-border": "var(--destructive)",
} as React.CSSProperties

export const toastSuccess = (message: string, description?: string) => {
  toast.success(message, {
    description,
    style: successStyle,
  })
}

export const toastError = (message: string, description?: string) => {
  toast.error(message, {
    description,
    style: errorStyle,
  })
}
