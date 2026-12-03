/**
 * Console navigation: one list drives the sidebar AND the breadcrumbs.
 *
 * `permission`: the item is shown only when the user has it (GET /me returns the keys). The API still checks
 * every call; hiding is only for a clean UI. `ready: false` = page not built yet (shown greyed with "Soon").
 */

import {
  ClipboardList,
  Droplets,
  FlaskConical,
  Globe2,
  Images,
  Inbox,
  LayoutDashboard,
  type LucideIcon,
  Receipt,
  ScrollText,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react"

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  permission?: string
  ready: boolean
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, ready: true }],
  },
  {
    label: "Operations",
    items: [
      { href: "/customers", label: "Customers", icon: Users, permission: "arki.customers.customer.read", ready: true },
      { href: "/services", label: "Services", icon: Droplets, permission: "arki.services.service.read", ready: false },
      {
        href: "/requests",
        label: "Service requests",
        icon: ClipboardList,
        permission: "arki.requests.service-request.read",
        ready: false,
      },
      { href: "/lab", label: "Laboratory", icon: FlaskConical, permission: "arki.lab.sample.create", ready: false },
      {
        href: "/finance",
        label: "Finance",
        icon: Receipt,
        permission: "arki.finance.quotation.create",
        ready: false,
      },
    ],
  },
  {
    label: "Website",
    items: [
      { href: "/website", label: "Website content", icon: Globe2, permission: "arki.cms.page.update", ready: true },
      {
        href: "/website/messages",
        label: "Messages",
        icon: Inbox,
        permission: "arki.cms.message.read",
        ready: true,
      },
      { href: "/website/media", label: "Photos", icon: Images, permission: "arki.cms.page.update", ready: true },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/users", label: "Users", icon: UserCog, permission: "arki.identity.user.read", ready: true },
      {
        href: "/roles",
        label: "Roles & permissions",
        icon: ShieldCheck,
        permission: "arki.identity.role.read",
        ready: true,
      },
      {
        href: "/audit-log",
        label: "Audit log",
        icon: ScrollText,
        permission: "arki.identity.audit-log.read",
        ready: true,
      },
    ],
  },
]

/** Breadcrumb label for each path segment. Unknown segments are shown as-is (e.g. an id or code). */
export const SEGMENT_LABELS: Record<string, string> = {
  ...Object.fromEntries(NAV.flatMap((g) => g.items).map((item) => [item.href.slice(1), item.label])),
  view: "Details",
  messages: "Messages",
  media: "Photos",
}
