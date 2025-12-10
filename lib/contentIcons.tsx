import {
  BookOpen,
  FileText,
  PlayCircle,
  ClipboardCheck,
  File,
  Video,
  Image,
  Link as LinkIcon,
  LucideIcon,
} from "lucide-react"

export function getContentIcon(contentType: string): LucideIcon {
  const type = contentType.toLowerCase()

  switch (type) {
    case "video":
    case "lecture":
      return Video
    case "assignment":
    case "homework":
      return ClipboardCheck
    case "quiz":
    case "test":
    case "exam":
      return FileText
    case "reading":
    case "document":
    case "pdf":
      return BookOpen
    case "link":
    case "url":
      return LinkIcon
    case "image":
    case "picture":
      return Image
    default:
      return File
  }
}

export function getContentColor(contentType: string): string {
  const type = contentType.toLowerCase()

  switch (type) {
    case "video":
    case "lecture":
      return "text-blue-500"
    case "assignment":
    case "homework":
      return "text-purple-500"
    case "quiz":
    case "test":
    case "exam":
      return "text-orange-500"
    case "reading":
    case "document":
    case "pdf":
      return "text-green-500"
    case "link":
    case "url":
      return "text-cyan-500"
    case "image":
    case "picture":
      return "text-pink-500"
    default:
      return "text-muted-foreground"
  }
}

