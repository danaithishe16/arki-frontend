/**
 * Website content: the shape of each editable section, the text the website shows when nothing has been
 * published yet (DEFAULT_CONTENT = the original hard-coded text), and the field list the console editor draws.
 *
 * Backend: app/modules/cms/content.py validates exactly these keys and fields (SECTION_SCHEMAS). Published
 * content comes from GET /public/site-content; drafts (preview) from GET /cms/preview.
 */

import { API_BASE } from "@/lib/api"

export interface SiteSettings {
  company_name: string
  tagline: string
  location: string
  email: string
  hours: string
  phone: string
  phone_label: string
}
export interface HeroContent {
  badge: string
  title_before: string
  title_highlight: string
  title_after: string
  description: string
  primary_cta: string
  secondary_cta: string
  image: string
  stat_value: string
  stat_label: string
  chip_title: string
  chip_text: string
}
export interface ServicesContent {
  eyebrow: string
  title: string
  lead: string
  cta_title: string
  cta_text: string
}
export interface AboutContent {
  heading: string
  mission: string
  vision: string
  values: { name: string; text: string }[]
  eyebrow: string
  title_before: string
  title_highlight: string
  title_after: string
  paragraphs: string[]
  checks: string[]
  image: string
}
export type IconName =
  | "check-circle"
  | "star"
  | "shield"
  | "award"
  | "users"
  | "leaf"
  | "droplet"
  | "flask"
  | "building"
  | "wrench"
  | "clock"
  | "heart"
export interface AdvantagesContent {
  eyebrow: string
  title: string
  lead: string
  items: { icon: IconName; title: string; text: string }[]
}
export interface ProcessContent {
  eyebrow: string
  title: string
  lead: string
  steps: { title: string; text: string }[]
}
export interface GalleryContent {
  eyebrow: string
  title: string
  lead: string
  images: { src: string; alt: string }[]
}
export interface ContactContent {
  eyebrow: string
  title: string
  lead: string
  phone_label: string
  phone: string
  emails_label: string
  emails: string[]
  address_label: string
  address: string
  map_url: string | null
  form_eyebrow: string
  form_title: string
}
export interface FooterContent {
  description: string
  facebook_url: string | null
  linkedin_url: string | null
  copyright: string
}

export interface SiteContent {
  site: SiteSettings
  hero: HeroContent
  services: ServicesContent
  about: AboutContent
  advantages: AdvantagesContent
  process: ProcessContent
  gallery: GalleryContent
  contact: ContactContent
  footer: FooterContent
}
export type SectionKey = keyof SiteContent

/** The text the website had before the CMS existed. Shown until a section is published. */
export const DEFAULT_CONTENT: SiteContent = {
  site: {
    company_name: "ARKI",
    tagline: "Environmental Services",
    location: "Addis Ababa, Ethiopia",
    email: "info@arkienvironmentalservice.com",
    hours: "Mon - Sun 8:00 AM to 8:00 PM",
    phone: "+251 911330007",
    phone_label: "Need water service?",
  },
  hero: {
    badge: "Professional Commitment to Quality and Compliance",
    title_before: "ARKI",
    title_highlight: "Environmental",
    title_after: "Services",
    description:
      "Committed to expanding its footprint in the WASH and environmental sector through innovation, digital solutions, and strategic partnerships.",
    primary_cta: "Explore Our Services",
    secondary_cta: "Contact the Team",
    image: "/arki-hero.webp",
    stat_value: "100%",
    stat_label: "Compliant",
    chip_title: "Certified & Safe",
    chip_text: "National & WHO standards",
  },
  services: {
    eyebrow: "What We Offer",
    title: "Our Services",
    lead: "Comprehensive water and environmental solutions to safeguard public health and promote sustainability",
    cta_title: "Ready to Get Started?",
    cta_text: "Contact us today to discuss how we can help with your water and environmental management needs.",
  },
  about: {
    heading: "About Our Company",
    mission:
      "To deliver high quality, professional, and sustainable services in water, sanitation, and environmental management through innovation, technical excellence, and partnerships that promote public health",
    vision:
      "To become Ethiopia's leading provider of sustainable water and environmental management solutions, contributing to healthier communities and resilient urban systems",
    values: [
      { name: "Integrity", text: "Committed to ethical practices and transparent operations" },
      { name: "Quality", text: "Delivering services that meet or exceed standards" },
      { name: "Sustainability", text: "Promoting long term, environmentally sound solutions" },
      { name: "Professionalism", text: "Upholding high technical and operational competence" },
      { name: "Collaboration", text: "Building partnerships with clients, communities, and institutions" },
    ],
    eyebrow: "About Us",
    title_before: "Leading",
    title_highlight: "Water Management",
    title_after: "in Ethiopia",
    paragraphs: [
      "Arki Environmental Services PLC is a dynamic and multidisciplinary company dedicated to delivering safe, sustainable, and innovative water and environmental solutions. The company was established to fill the critical gap in ensuring the cleanliness, safety, and sustainability of water storage, distribution systems, and environmental infrastructure in Ethiopia.",
      "Arki operates with a strong technical, managerial, and administrative foundation, ensuring the highest standards of service delivery, compliance, and professionalism. The company's core philosophy is built on three principles: quality, reliability, and sustainability ensuring that clients receive services that not only meet but exceed national and international water and sanitation standards.",
    ],
    checks: ["Integrity & Honesty", "Excellence in Service", "Safety Priority", "Eco-Friendly Methods"],
    image: "/arki-about.webp",
  },
  advantages: {
    eyebrow: "Why Choose ARKI?",
    title: "Our Key Advantages",
    lead: "Discover why leading organizations and communities across Ethiopia trust ARKI Environmental Services for their water and environmental management needs.",
    items: [
      {
        icon: "check-circle",
        title: "Specialized Expertise",
        text: "Combining engineering know-how with environmental health standards, we ensure safe and compliant water management solutions",
      },
      {
        icon: "star",
        title: "Certified SOPs",
        text: "Following national and international standards including ES 583/2015 and WHO guidelines for water quality and sanitation",
      },
      {
        icon: "shield",
        title: "Safety First",
        text: "Adherence to Occupational Health & Safety protocols to protect both workers and clients during all operations",
      },
      {
        icon: "award",
        title: "Quality Assurance",
        text: "Rigorous quality control at every stage, from initial assessment to final testing and certification of services",
      },
      {
        icon: "users",
        title: "Experienced Team",
        text: "Professional team with years of experience in water management, sanitation, and environmental infrastructure",
      },
      {
        icon: "leaf",
        title: "Eco-Friendly Practices",
        text: "Sustainable and environmentally responsible methods that promote long-term water conservation and public health",
      },
    ],
  },
  process: {
    eyebrow: "Simple Process",
    title: "How It Works",
    lead: "Our streamlined process ensures professional, efficient, and reliable water management services",
    steps: [
      {
        title: "Assessment & Consultation",
        text: "Our team conducts a thorough assessment of your water systems and provides expert consultation on the best solutions.",
      },
      {
        title: "Service Implementation",
        text: "We implement our professional services using certified methods and eco-friendly products following international standards.",
      },
      {
        title: "Quality Assurance",
        text: "Complete testing and quality verification to ensure optimal water quality, with ongoing maintenance support.",
      },
    ],
  },
  gallery: {
    eyebrow: "Gallery",
    title: "Our Recent Works",
    lead: "A look at completed cleaning, disinfection, and water management projects across Ethiopia",
    images: [
      { src: "/arki-gallery-1.webp", alt: "Tank cleaning project" },
      { src: "/arki-gallery-2.webp", alt: "Disinfection work on site" },
      { src: "/arki-gallery-3.webp", alt: "Water management project" },
    ],
  },
  contact: {
    eyebrow: "Get in Touch with us",
    title: "Contact with the Team",
    lead: "Reach out to ARKI Environmental Services for professional water and environmental management solutions tailored to your needs.",
    phone_label: "Have any questions?",
    phone: "+251 911330007",
    emails_label: "Write a mail",
    emails: ["yosephkebede@arkienvironmentalservice.com", "danieltesfaye@arkienvironmentalservice.com"],
    address_label: "Visit our location",
    address: "Addis Ababa, Lemi Kura Sub City Wereda 10, Abuki Building 4th Floor",
    map_url:
      "https://www.google.com/maps/search/?api=1&query=Abuki%20Building%2C%20Lemi%20Kura%20Sub%20City%2C%20Addis%20Ababa",
    form_eyebrow: "Write Message",
    form_title: "Send a Message",
  },
  footer: {
    description:
      "Professional water management solutions for safe, hygienic water quality. Protecting public health across Ethiopia.",
    facebook_url: null,
    linkedin_url: null,
    copyright: "© 2025 ARKI Environmental Services. All rights reserved.",
  },
}

/**
 * Published (or draft) sections over the defaults. A section is replaced field by field, so a field the
 * backend does not send (for example one added to the website later) keeps its default.
 */
export function mergeContent(remote: Partial<Record<string, unknown>> | null | undefined): SiteContent {
  const out = { ...DEFAULT_CONTENT } as Record<string, unknown>
  for (const key of Object.keys(DEFAULT_CONTENT)) {
    const value = remote?.[key]
    if (value && typeof value === "object" && !Array.isArray(value)) {
      out[key] = { ...(DEFAULT_CONTENT as unknown as Record<string, object>)[key], ...(value as object) }
    }
  }
  return out as unknown as SiteContent
}

/** The API server's origin (http://localhost:8000), where uploaded images live under /media/. */
export const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE).origin
  } catch {
    return ""
  }
})()

/** Image paths: "/media/…" are uploads on the API server; "/arki-…" are files in this site's public/ folder. */
export function mediaUrl(src: string): string {
  return src.startsWith("/media/") ? API_ORIGIN + src : src
}

/** "+251 911330007" → "tel:+251911330007". */
export function telHref(phone: string): string {
  return "tel:" + phone.replace(/[^\d+]/g, "")
}

/** Icons an editor can choose for "Why choose us" cards (24×24 stroke paths, same style as the website). */
export const ICONS: Record<IconName, { label: string; paths: string[] }> = {
  "check-circle": { label: "Check", paths: ["M9 12l2 2 4-4", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z"] },
  star: { label: "Star", paths: ["M12 2l2.4 4.9 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8L12 2z"] },
  shield: { label: "Shield", paths: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"] },
  award: { label: "Award", paths: ["M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10z", "M8.5 14 7 22l5-3 5 3-1.5-8"] },
  users: {
    label: "Team",
    paths: [
      "M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2",
      "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
      "M21 21v-2a4 4 0 0 0-3-3.9",
      "M16 3.1a4 4 0 0 1 0 7.8",
    ],
  },
  leaf: {
    label: "Leaf",
    paths: ["M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8a10 10 0 0 1-10 10z", "M2 21c0-3 1.9-5.5 5.5-6"],
  },
  droplet: { label: "Water", paths: ["M12 3c3 4 5.5 7 5.5 10.5a5.5 5.5 0 1 1-11 0C6.5 10 9 7 12 3z"] },
  flask: {
    label: "Lab",
    paths: ["M9 3h6", "M10 3v5.5L5.5 17a3 3 0 0 0 2.7 4.5h7.6a3 3 0 0 0 2.7-4.5L14 8.5V3", "M7.5 14h9"],
  },
  building: {
    label: "Building",
    paths: ["M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16", "M4 21h16", "M8 7h4M8 11h4M8 15h4"],
  },
  wrench: {
    label: "Tools",
    paths: ["M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18v3h3l5.7-5.7a4.5 4.5 0 0 0 6-6L14.5 12l-2.5-2.5 2.7-3.2z"],
  },
  clock: { label: "Clock", paths: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7v5l3 2"] },
  heart: {
    label: "Care",
    paths: ["M12 21C7 17 3 13.5 3 9.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 3.5c0 4-4 7.5-9 11.5z"],
  },
}

// --- the console editor's field list -----------------------------------------------------------------

export type FieldDef =
  | { key: string; label: string; type: "text"; max: number; required?: boolean; help?: string }
  | { key: string; label: string; type: "textarea"; max: number; rows?: number; help?: string }
  | { key: string; label: string; type: "email" | "phone" | "image" | "icon"; help?: string }
  | { key: string; label: string; type: "url"; help?: string }
  | {
      key: string
      label: string
      type: "strings"
      max: number
      min: number
      limit: number
      item: string
      long?: boolean
      email?: boolean
      help?: string
    }
  | { key: string; label: string; type: "list"; min: number; limit: number; item: string; fields: FieldDef[] }

export interface SectionMeta {
  key: SectionKey
  label: string
  description: string
  /** Where it is on the home page (#anchor), for "Preview". */
  anchor: string
  fields: FieldDef[]
}

const text = (key: string, label: string, max: number, extra: { required?: boolean; help?: string } = {}) =>
  ({ key, label, type: "text", max, ...extra }) as const
const area = (key: string, label: string, max: number, rows = 3, help?: string) =>
  ({ key, label, type: "textarea", max, rows, help }) as const

export const SECTIONS: SectionMeta[] = [
  {
    key: "hero",
    label: "Hero",
    description: "The first thing visitors see: headline, short text, buttons and the big photo.",
    anchor: "top",
    fields: [
      text("badge", "Small badge above the title", 120),
      text("title_before", "Title — first part", 60, { required: true }),
      text("title_highlight", "Title — coloured part", 60, { required: true }),
      text("title_after", "Title — last part", 60),
      area("description", "Text under the title", 500),
      text("primary_cta", "Main button", 40),
      text("secondary_cta", "Second button", 40),
      { key: "image", label: "Photo", type: "image" },
      text("stat_value", "Badge number", 12),
      text("stat_label", "Badge label", 30),
      text("chip_title", "Card on the photo — title", 60),
      text("chip_text", "Card on the photo — text", 80),
    ],
  },
  {
    key: "services",
    label: "Services intro",
    description: "Heading above the service cards and the call to action on each service page.",
    anchor: "services",
    fields: [
      text("eyebrow", "Small label", 60),
      text("title", "Title", 80, { required: true }),
      area("lead", "Introduction", 300),
      text("cta_title", "Service page — call to action title", 80, { required: true }),
      area("cta_text", "Service page — call to action text", 300),
    ],
  },
  {
    key: "about",
    label: "About",
    description: "Mission, vision, values and the company story.",
    anchor: "about",
    fields: [
      text("heading", "Section heading", 80, { required: true }),
      area("mission", "Mission", 600, 4),
      area("vision", "Vision", 600, 4),
      {
        key: "values",
        label: "Values",
        type: "list",
        min: 1,
        limit: 8,
        item: "value",
        fields: [text("name", "Value", 40, { required: true }), area("text", "What it means", 200, 2)],
      },
      text("eyebrow", "Story — small label", 60),
      text("title_before", "Story title — first part", 60, { required: true }),
      text("title_highlight", "Story title — coloured part", 60),
      text("title_after", "Story title — last part", 60),
      {
        key: "paragraphs",
        label: "Story paragraphs",
        type: "strings",
        max: 1500,
        min: 1,
        limit: 4,
        item: "paragraph",
        long: true,
      },
      { key: "checks", label: "Highlights (ticks)", type: "strings", max: 60, min: 0, limit: 8, item: "highlight" },
      { key: "image", label: "Photo", type: "image" },
    ],
  },
  {
    key: "advantages",
    label: "Why choose us",
    description: "The dark section with the advantage cards.",
    anchor: "why",
    fields: [
      text("eyebrow", "Small label", 60),
      text("title", "Title", 80, { required: true }),
      area("lead", "Introduction", 400),
      {
        key: "items",
        label: "Cards",
        type: "list",
        min: 1,
        limit: 9,
        item: "card",
        fields: [
          { key: "icon", label: "Icon", type: "icon" },
          text("title", "Title", 60, { required: true }),
          area("text", "Text", 300, 3),
        ],
      },
    ],
  },
  {
    key: "process",
    label: "How it works",
    description: "The numbered steps.",
    anchor: "how",
    fields: [
      text("eyebrow", "Small label", 60),
      text("title", "Title", 80, { required: true }),
      area("lead", "Introduction", 300),
      {
        key: "steps",
        label: "Steps",
        type: "list",
        min: 2,
        limit: 4,
        item: "step",
        fields: [text("title", "Title", 60, { required: true }), area("text", "Text", 300, 3)],
      },
    ],
  },
  {
    key: "gallery",
    label: "Gallery",
    description: "Photos of recent work.",
    anchor: "gallery",
    fields: [
      text("eyebrow", "Small label", 60),
      text("title", "Title", 80, { required: true }),
      area("lead", "Introduction", 300),
      {
        key: "images",
        label: "Photos",
        type: "list",
        min: 0,
        limit: 12,
        item: "photo",
        fields: [
          { key: "src", label: "Photo", type: "image" },
          text("alt", "Short description", 200, { help: "Read aloud by screen readers and used by search engines" }),
        ],
      },
    ],
  },
  {
    key: "contact",
    label: "Contact",
    description: "Phone, emails, address and the message form headings.",
    anchor: "contact",
    fields: [
      text("eyebrow", "Small label", 60),
      text("title", "Title", 80, { required: true }),
      area("lead", "Introduction", 400),
      text("phone_label", "Phone — label", 60),
      { key: "phone", label: "Phone", type: "phone" },
      text("emails_label", "Emails — label", 60),
      { key: "emails", label: "Emails", type: "strings", max: 254, min: 1, limit: 4, item: "email", email: true },
      text("address_label", "Address — label", 60),
      area("address", "Address", 200, 2),
      { key: "map_url", label: "Map link", type: "url", help: "Optional. A Google Maps link starting with https://" },
      text("form_eyebrow", "Form — small label", 60),
      text("form_title", "Form — title", 80, { required: true }),
    ],
  },
  {
    key: "footer",
    label: "Footer",
    description: "Short company text, social links and copyright line.",
    anchor: "footer",
    fields: [
      area("description", "Company text", 300),
      { key: "facebook_url", label: "Facebook page", type: "url", help: "Optional. Empty = icon hidden" },
      { key: "linkedin_url", label: "LinkedIn page", type: "url", help: "Optional. Empty = icon hidden" },
      text("copyright", "Copyright line", 120),
    ],
  },
  {
    key: "site",
    label: "Company details",
    description: "Name, phone, email and opening hours in the top bar and menu.",
    anchor: "top",
    fields: [
      text("company_name", "Company name", 80, { required: true }),
      text("tagline", "Under the name", 80),
      text("location", "Location", 120),
      { key: "email", label: "General email", type: "email" },
      text("hours", "Opening hours", 80),
      { key: "phone", label: "Phone", type: "phone" },
      text("phone_label", "Text above the phone", 60),
    ],
  },
]
