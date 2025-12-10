"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronRight, type LucideIcon } from "lucide-react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"

export function NavMain({
  items,
}: {
  items: {
    title: string
    url: string
    icon?: LucideIcon
    isActive?: boolean
    items?: {
      title: string
      url: string
    }[]
  }[]
}) {
  const pathname = usePathname()

  return (
    <SidebarGroup className="px-2">
      <SidebarGroupLabel className="px-2 mb-2 text-xs font-normal text-muted-foreground">Quick actions</SidebarGroupLabel>
      <SidebarMenu className="gap-1">
        {items.map((item) => {
          // Check if any child item is active (for parent items with sub-items)
          const hasActiveChild = item.items?.some(subItem => 
            pathname === subItem.url || pathname.startsWith(subItem.url + '/')
          ) || false
          
          // For items with sub-items, check if pathname matches the parent URL or any child
          // For items without sub-items, only match exactly (to prevent /admin matching /admin/lms)
          let matchesThisItem: boolean
          if (item.items && item.items.length > 0) {
            // Items with sub-items: match exact path or paths that start with the item URL followed by '/'
            matchesThisItem = pathname === item.url || pathname.startsWith(item.url + '/')
          } else {
            // Items without sub-items: only match exactly
            matchesThisItem = pathname === item.url
          }
          
          // Check if any other item has a more specific match (longer URL that also matches)
          const hasMoreSpecificMatch = items.some(otherItem => {
            if (otherItem.url === item.url) return false // Skip self
            // Check if other item's URL is longer and also matches (exact match or starts with)
            return otherItem.url.length > item.url.length &&
                   (pathname === otherItem.url || pathname.startsWith(otherItem.url + '/'))
          })
          
          const isActive = (matchesThisItem && !hasMoreSpecificMatch) || hasActiveChild || item.isActive
          
          // If item has sub-items, render as collapsible
          if (item.items && item.items.length > 0) {
            return (
              <Collapsible
                key={item.title}
                asChild
                defaultOpen={isActive}
                className="group/collapsible"
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton tooltip={item.title} isActive={isActive}>
                      {item.icon && <item.icon />}
                      <span>{item.title}</span>
                      <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.items.map((subItem) => (
                        <SidebarMenuSubItem key={subItem.title}>
                          <SidebarMenuSubButton asChild isActive={pathname === subItem.url}>
                            <Link href={subItem.url}>
                              <span>{subItem.title}</span>
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
            )
          }
          // If no sub-items, render as simple link
          return (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild tooltip={item.title} isActive={isActive}>
                <Link href={item.url}>
                  {item.icon && <item.icon />}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
