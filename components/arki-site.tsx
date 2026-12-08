"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import SiteBooking, { type BookingForm } from "@/components/site-booking";
import "./arki-site.css";
import { api, API_BASE } from "@/lib/api";
import {
  ICONS,
  mediaUrl,
  mergeContent,
  telHref,
  type SiteContent,
} from "@/lib/site-content";

/* ---------- icon helper (mirrors the artifact's `this.icon(paths, size)`) ---------- */
function Icon({ paths, size = 26 }: { paths: string[]; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

/* ---------- data ---------- */
type Service = {
  num: string;
  title: string;
  short: string;
  subtitle: string;
  iconPaths: string[];
  provides: string[];
  benefits: string[];
  /** Set for services from the backend catalogue: the booking form is shown only for those. */
  code?: string;
  /** Photo on the service card and the service page (by service code, see SERVICE_PHOTOS). */
  photo?: string;
  form?: BookingForm | null;
};

const SERVICES: Service[] = [
  {
    num: "01",
    title:
      "Water Tank, Pipeline, and Water Well Cleaning and Disinfection Services",
    short: "Cleaning & Disinfection",
    subtitle:
      "Professional cleaning and disinfection services ensuring safe, hygienic water storage and distribution systems throughout Ethiopia.",
    iconPaths: ["M12 3c3 4 5.5 7 5.5 10.5a5.5 5.5 0 1 1-11 0C6.5 10 9 7 12 3z"],
    provides: [
      "Mechanical and chemical cleaning of reservoirs, overhead tanks, and underground tanks",
      "Pipeline flushing, disinfection, and comprehensive leak assessment",
      "Safe disinfection protocols using certified disinfectants and rigorous testing",
    ],
    benefits: [
      "Eliminates harmful bacteria and contaminants",
      "Extends lifespan of water infrastructure",
      "Ensures regulatory compliance",
      "Protects public health and prevents waterborne diseases",
    ],
  },
  {
    num: "02",
    title: "Water Quality Monitoring and Water Treatment Services",
    short: "Water Quality & Treatment",
    subtitle:
      "Comprehensive water testing and treatment solutions to ensure your water meets the highest safety and quality standards.",
    iconPaths: [
      "M9 3h6",
      "M10 3v5.5L5.5 17a3 3 0 0 0 2.7 4.5h7.6a3 3 0 0 0 2.7-4.5L14 8.5V3",
      "M7.5 14h9",
    ],
    provides: [
      "Physico-chemical and bacteriological water testing using advanced laboratory equipment",
      "Treatment system design, installation, and ongoing maintenance",
      "On-site monitoring and detailed reporting for clients and regulatory compliance",
    ],
    benefits: [
      "Early detection of water quality issues",
      "Ensures safe drinking water for your facility",
      "Meets national and international standards",
      "Reduces health risks and liability",
    ],
  },
  {
    num: "03",
    title:
      "Consultancy Services in Water, Sanitation, and Environmental Management",
    short: "Consultancy Services",
    subtitle:
      "Expert advisory services to help organizations plan, implement, and optimize their water and sanitation infrastructure.",
    iconPaths: [
      "M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16",
      "M4 21h16",
      "M8 7h4M8 11h4M8 15h4",
    ],
    provides: [
      "Feasibility studies and comprehensive project designs",
      "Technical assistance and capacity-building programs for staff",
      "Smart water system planning and management solutions",
    ],
    benefits: [
      "Evidence-based decision making",
      "Optimized resource allocation",
      "Enhanced technical capacity",
      "Sustainable and scalable solutions",
    ],
  },
  {
    num: "04",
    title: "Management of Water and Sanitation Facilities and Infrastructure",
    short: "Facility Management",
    subtitle:
      "End-to-end facility management services ensuring optimal performance, reliability, and longevity of water infrastructure.",
    iconPaths: [
      "M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18v3h3l5.7-5.7a4.5 4.5 0 0 0 6-6L14.5 12l-2.5-2.5 2.7-3.2z",
    ],
    provides: [
      "Operation and maintenance of boreholes, distribution networks, and communal systems",
      "Comprehensive facility inspection and cleaning schedules",
      "System performance optimization and efficiency improvements",
    ],
    benefits: [
      "Maximized system uptime and reliability",
      "Reduced operational costs",
      "Extended infrastructure lifespan",
      "Improved service delivery to end users",
    ],
  },
];

/* Services from the backend catalogue (GET /public/services): same order and wording as SERVICES above,
   which stays as the fallback when the API cannot be reached. Icons stay here, chosen by the service code. */
type PublicService = {
  code: string;
  name: { en: string };
  short_name: { en: string };
  summary: { en: string } | null;
  provides: { en: string }[];
  benefits: { en: string }[];
  form?: BookingForm | null;
};

const SERVICE_ICONS: Record<string, string[]> = {
  "cleaning-disinfection": SERVICES[0].iconPaths,
  "water-quality": SERVICES[1].iconPaths,
  consultancy: SERVICES[2].iconPaths,
  "facility-management": SERVICES[3].iconPaths,
};

/* Default hero photo (water from a tap into cupped hands); the hero drops drip from its hands. */
const TAP_PHOTO = "/arki-hero-wide.webp";
/* Points along the lower edge of the hands in that photo (fractions of its width / height), drop size, how
   long one drop cycle takes, and when the first starts. These drops fall out of the hero and land on the next section with a ripple. */
const HAND_DRIPS = [
  { x: 0.318, y: 0.552, s: "15px", t: "3.4s", delay: "0.2s" },
  { x: 0.346, y: 0.583, s: "11px", t: "2.9s", delay: "1.4s" },
  { x: 0.502, y: 0.655, s: "17px", t: "3.8s", delay: "0.8s" },
  { x: 0.551, y: 0.68, s: "13px", t: "3.1s", delay: "2.1s" },
  { x: 0.582, y: 0.69, s: "16px", t: "4.1s", delay: "2.9s" },
  { x: 0.612, y: 0.676, s: "10px", t: "3.6s", delay: "1.1s" },
];

/* Real Arki work photos for the service cards and service pages (public/, compressed to webp).
   A service the list does not know gets one of them by its position. */
const SERVICE_PHOTOS: Record<string, string> = {
  "cleaning-disinfection": "/arki-svc-cleaning.webp",
  "water-quality": "/arki-svc-quality.webp",
  consultancy: "/arki-svc-consultancy.webp",
  "facility-management": "/arki-svc-facility.webp",
};
const PHOTO_ORDER = Object.values(SERVICE_PHOTOS);
const photoFor = (svc: Service, i: number) =>
  svc.photo ?? PHOTO_ORDER[i % PHOTO_ORDER.length];

export function toServices(
  list: PublicService[] | null | undefined,
): Service[] | null {
  if (!list || !list.length) return null;
  return list.map((svc, i) => ({
    num: String(i + 1).padStart(2, "0"),
    title: svc.name.en,
    short: svc.short_name.en,
    subtitle: svc.summary?.en ?? "",
    iconPaths: SERVICE_ICONS[svc.code] ?? ICONS.droplet.paths,
    provides: svc.provides.map((x) => x.en),
    benefits: svc.benefits.map((x) => x.en),
    code: svc.code,
    photo: SERVICE_PHOTOS[svc.code],
    form: svc.form ?? null,
  }));
}

export type SiteInitial = {
  content?: Partial<Record<string, unknown>> | null;
  services?: PublicService[] | null;
};

/* small inline svgs reused in a few spots */
const TapFlipIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.5}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M17 2.1 21 6l-3.9 3.9M21 6H8a5 5 0 0 0 0 10h1" />
  </svg>
);
/* About cards: the three faces of the company. Photos are Arki work photos from public/. */
const MissionIcon = ({ s = 26 }: { s?: number }) => (
  <svg
    width={s}
    height={s}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
  >
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
  </svg>
);
const VisionIcon = ({ s = 26 }: { s?: number }) => (
  <svg
    width={s}
    height={s}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
  >
    <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const ValuesIcon = ({ s = 26 }: { s?: number }) => (
  <svg
    width={s}
    height={s}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
  >
    <path d="M12 21C7 17 3 13.5 3 9.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 3.5c0 4-4 7.5-9 11.5z" />
  </svg>
);
const ABOUT_CARDS = [
  {
    title: "Our Mission",
    tone: "blue",
    photo: "/arki-svc-quality.webp",
    Mark: MissionIcon,
  },
  {
    title: "Our Vision",
    tone: "green",
    photo: "/arki-svc-facility.webp",
    Mark: VisionIcon,
  },
  {
    title: "Our Values",
    tone: "deep",
    photo: "/arki-svc-consultancy.webp",
    Mark: ValuesIcon,
  },
];

const CheckIcon = ({ w = 13, sw = 3 }: { w?: number; sw?: number }) => (
  <svg
    width={w}
    height={w}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={sw}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m5 12 5 5 9-10" />
  </svg>
);

export default function ArkiSite({ initial }: { initial?: SiteInitial }) {
  // Content baked in at build time (app/page.tsx), refreshed in the browser so a publish shows without a
  // rebuild. ?preview=1 shows drafts instead, for signed-in editors (the console's "Preview" button).
  const [content, setContent] = useState<SiteContent>(() =>
    mergeContent(initial?.content),
  );
  const [services, setServices] = useState<Service[]>(
    () => toServices(initial?.services) ?? SERVICES,
  );
  const [preview, setPreview] = useState(false);
  const { site, hero, about, advantages, process, gallery, contact, footer } =
    content;

  const [slide, setSlide] = useState(0);
  /* Light / dark: the script in app/page.tsx already set <html data-arki-theme> before the first paint
     (saved choice, else the system setting); this state only drives the button's label. */
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(
      document.documentElement.getAttribute("data-arki-theme") === "dark",
    );
  }, []);
  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    const apply = () =>
      document.documentElement.setAttribute("data-arki-theme", next);
    // A soft cross-fade where the browser supports it.
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => unknown;
    };
    if (doc.startViewTransition) doc.startViewTransition(apply);
    else apply();
    setDark(!dark);
    try {
      localStorage.setItem("arki-theme", next);
    } catch {
      // private mode: the choice lasts for this page only
    }
  };
  /* Hero captions under the title: the tagline first, then one per service (max 4); the dots pick one. */
  const heroSlides = [
    { label: site.tagline },
    ...services.slice(0, 4).map((svc) => ({ label: svc.short || svc.title })),
  ];
  /* The drips are placed on the tap of the default hero photo, so they show only with that photo. */
  const tapPhoto = hero.image.endsWith(TAP_PHOTO);
  const shownSlide = slide % heroSlides.length;
  const [scrolled, setScrolled] = useState(false);
  const [page, setPage] = useState<number | null>(null);
  const [svcOpen, setSvcOpen] = useState(false);
  // Which service panel is open in the services section.
  const [svcActive, setSvcActive] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [flip, setFlip] = useState<boolean[]>([false, false, false]);
  const [sending, setSending] = useState(false);
  const [formNote, setFormNote] = useState<{
    text: string;
    color: string;
  } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const pendingScroll = useRef<string | null>(null);
  const fields = {
    name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    phone: useRef<HTMLInputElement>(null),
    subject: useRef<HTMLInputElement>(null),
    msg: useRef<HTMLTextAreaElement>(null),
  };

  const honeypot = useRef<HTMLInputElement>(null);
  const formEndpoint = API_BASE + "/public/contact"; // saved in the console under Website → Messages

  /* ---- live content: published sections and the service catalogue (or drafts in preview mode) ---- */
  useEffect(() => {
    let alive = true;
    const isPreview =
      new URLSearchParams(window.location.search).get("preview") === "1";
    const load = isPreview
      ? api<{ sections: Record<string, unknown> }>("/cms/preview")
      : fetch(API_BASE + "/public/site-content").then((r) =>
          r.ok ? r.json() : Promise.reject(r.status),
        );
    load
      .then((data: { sections?: Record<string, unknown> }) => {
        if (!alive) return;
        setContent(mergeContent(data.sections));
        setPreview(isPreview);
      })
      .catch(() => {
        /* keep the built-in text */
      });
    fetch(API_BASE + "/public/services")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((list: PublicService[]) => {
        const mapped = toServices(list);
        if (alive && mapped) setServices(mapped);
      })
      .catch(() => {
        /* keep the built-in services */
      });
    return () => {
      alive = false;
    };
  }, []);

  /* ---- scroll-shrink nav ---- */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* ---- scroll-reveal: an element gets `data-shown` when it scrolls into view; the CSS then plays a soft
     rise + fade + un-blur (arki-in). An attribute, not a class: a React re-render that rewrites className
     (a flip card toggling `flipped`) cannot wipe it. No inline transform, so the hover lift still works. ---- */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>(".reveal"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.setAttribute("data-shown", "");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [page]);

  /* ---- parallax: photos marked data-parallax="0.3" move slower than the page. One update per frame; off
     for people who ask for reduced motion. ---- */
  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      root.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        const box = (el.parentElement ?? el).getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) return;
        const speed = Number(el.dataset.parallax) || 0.2;
        const shift = -(box.top + box.height / 2 - vh / 2) * speed;
        el.style.transform = "translate3d(0, " + shift.toFixed(1) + "px, 0)";
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [page]);

  /* ---- hero captions: the next one after 5.2 s. A timeout per caption (not an interval), so choosing a dot
     restarts the wait. Off on service pages and for people who ask for reduced motion. ---- */
  useEffect(() => {
    if (
      page !== null ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = window.setTimeout(
      () => setSlide((n) => (n + 1) % heroSlides.length),
      5200,
    );
    return () => window.clearTimeout(timer);
  }, [slide, page, heroSlides.length]);

  /* ---- deferred smooth scroll after returning to home ---- */
  useEffect(() => {
    if (page !== null) return;
    const id = pendingScroll.current;
    if (!id) return;
    pendingScroll.current = null;
    requestAnimationFrame(() => {
      if (id === "top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const el = document.getElementById(id);
      if (el)
        window.scrollTo({
          top: el.getBoundingClientRect().top + window.scrollY - 90,
          behavior: "smooth",
        });
    });
  }, [page]);

  const navTo = (id: string) => {
    setSvcOpen(false);
    setMenuOpen(false);
    if (page !== null) {
      pendingScroll.current = id;
      setPage(null);
    } else if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const el = document.getElementById(id);
      if (el)
        window.scrollTo({
          top: el.getBoundingClientRect().top + window.scrollY - 90,
          behavior: "smooth",
        });
    }
  };

  const go = (i: number) => {
    setSvcOpen(false);
    setMenuOpen(false);
    setPage(i);
    window.scrollTo(0, 0);
  };

  const flipCard = (i: number) =>
    setFlip((f) => f.map((v, idx) => (idx === i ? !v : v)));
  // Tap / click: only on touch screens (mouse devices flip on hover, see arki-site.css).
  const tapFlip = (i: number) => {
    if (!window.matchMedia("(hover: hover)").matches) flipCard(i);
  };
  // Mouse light on the open service panel: where the pointer is, in px inside the panel.
  const followPointer = (e: {
    currentTarget: HTMLElement;
    clientX: number;
    clientY: number;
  }) => {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", e.clientX - box.left + "px");
    e.currentTarget.style.setProperty("--my", e.clientY - box.top + "px");
  };

  const sendMsg = async () => {
    const data = {
      name: fields.name.current?.value || "",
      email: fields.email.current?.value || "",
      phone: fields.phone.current?.value || "",
      subject:
        fields.subject.current?.value || "Service Inquiry — ARKI Website",
      message: fields.msg.current?.value || "",
    };
    if (!data.name || !data.email || !data.message) {
      setFormNote({
        text: "Please fill in your name, email, and message.",
        color: "#C0392B",
      });
      return;
    }
    setSending(true);
    setFormNote(null);
    try {
      const res = await fetch(formEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          ...data,
          website: honeypot.current?.value || "",
        }),
      });
      if (res.status === 429) {
        setSending(false);
        setFormNote({
          text: "You have sent several messages already. Please wait a few minutes or call us.",
          color: "#C0392B",
        });
        return;
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      Object.values(fields).forEach((r) => {
        if (r.current) r.current.value = "";
      });
      setSending(false);
      setFormNote({
        text: "Message sent! We will get back to you shortly.",
        color: "#3E9A32",
      });
    } catch {
      setSending(false);
      setFormNote({
        text: "Could not send right now — please email us directly at the addresses on the left.",
        color: "#C0392B",
      });
    }
  };

  const current = page === null ? null : services[page];

  return (
    <div className="arki-root" ref={rootRef}>
      {preview && (
        <div className="arki-preview-bar" role="status">
          Preview — you are seeing unpublished drafts. Visitors still see the
          published website.
          <a href="/website">Back to the editor</a>
        </div>
      )}
      {/* ---------------- TOP BAR ---------------- */}
      <div className="arki-topbar">
        <div className="arki-topbar-inner">
          <div className="arki-topbar-left">
            <span className="arki-topbar-item">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              {site.location}
            </span>
            <span className="arki-topbar-item">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              {site.email}
            </span>
          </div>
          <span className="arki-topbar-item">
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            {site.hours}
          </span>
        </div>
      </div>

      {/* ---------------- NAV ---------------- */}
      <nav className={"arki-nav" + (scrolled ? " scrolled" : "")}>
        <div className="arki-nav-inner">
          <a className="arki-brand" onClick={() => navTo("top")}>
            <img
              className="arki-brand-logo"
              src="/arki-logo.png"
              alt="ARKI logo"
            />
            <span>
              <span className="arki-brand-name">{site.company_name}</span>
              <span className="arki-brand-sub">{site.tagline}</span>
            </span>
          </a>
          <div className="arki-nav-links">
            <a className="arki-nav-link" onClick={() => navTo("top")}>
              Home
            </a>
            <div
              className="arki-nav-svc-wrap"
              onMouseEnter={() => setSvcOpen(true)}
              onMouseLeave={() => setSvcOpen(false)}
            >
              <a
                className="arki-nav-svc-toggle"
                onClick={() => navTo("services")}
              >
                Services{" "}
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </a>
              {svcOpen && (
                <div className="arki-svc-dropdown">
                  <div className="arki-svc-dropdown-inner">
                    {services.map((svc, i) => (
                      <a
                        key={i}
                        className="arki-svc-dropdown-item"
                        onClick={() => go(i)}
                      >
                        <span className="arki-svc-dropdown-icon">
                          <Icon paths={svc.iconPaths} size={18} />
                        </span>
                        {svc.short}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <a className="arki-nav-link" onClick={() => navTo("about")}>
              About
            </a>
            <a className="arki-nav-link" onClick={() => navTo("how")}>
              How It Works
            </a>
            <a className="arki-nav-link" onClick={() => navTo("gallery")}>
              Gallery
            </a>
            <a className="arki-nav-link" onClick={() => navTo("contact")}>
              Contact
            </a>
          </div>
          <a href={telHref(site.phone)} className="arki-nav-phone">
            <span className="arki-nav-phone-icon">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.25a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z" />
              </svg>
            </span>
            <span>
              <span className="arki-nav-phone-label">{site.phone_label}</span>
              <span className="arki-nav-phone-num">{site.phone}</span>
            </span>
          </a>
          <button
            type="button"
            className="arki-theme-btn"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Light mode" : "Dark mode"}
          >
            <svg
              className="sun"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="4.2" fill="currentColor" />
              <path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
            </svg>
            <svg
              className="moon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" />
            </svg>
          </button>
          <a
            href="/login"
            className="arki-nav-login"
            aria-label="Staff sign in"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span className="arki-nav-login-text">Sign in</span>
          </a>
          <button
            className="arki-hamburger"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
        <div className={"arki-mobile-menu" + (menuOpen ? " open" : "")}>
          <a className="arki-mobile-link" onClick={() => navTo("top")}>
            Home
          </a>
          <a className="arki-mobile-link" onClick={() => navTo("services")}>
            Services
          </a>
          {services.map((svc, i) => (
            <a key={i} className="arki-mobile-sub" onClick={() => go(i)}>
              {svc.short}
            </a>
          ))}
          <a className="arki-mobile-link" onClick={() => navTo("about")}>
            About
          </a>
          <a className="arki-mobile-link" onClick={() => navTo("how")}>
            How It Works
          </a>
          <a className="arki-mobile-link" onClick={() => navTo("gallery")}>
            Gallery
          </a>
          <a className="arki-mobile-link" onClick={() => navTo("contact")}>
            Contact
          </a>
          <a href="/login" className="arki-mobile-link">
            Staff sign in
          </a>
          <a href={telHref(site.phone)} className="arki-mobile-phone">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.25a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z" />
            </svg>
            {site.phone}
          </a>
        </div>
      </nav>

      {/* ================= HOME ================= */}
      {page === null && (
        <>
          {/* ---------------- HERO ---------------- */}
          <header id="top" className="arki-hero">
            <div className="arki-hero-media" aria-hidden="true">
              <div className="arki-hero-clip">
                <div className="arki-hero-photo">
                  <div className="arki-hero-zoom">
                    <img
                      src={mediaUrl(hero.image)}
                      alt=""
                      fetchPriority="high"
                    />
                  </div>
                </div>
              </div>
              <div className="arki-hero-fade" />
              {tapPhoto &&
                HAND_DRIPS.map((h, i) => (
                  <span
                    key={i}
                    className="arki-spill"
                    style={
                      {
                        "--px": h.x,
                        "--py": h.y,
                        "--s": h.s,
                        "--t": h.t,
                        "--delay": h.delay,
                      } as CSSProperties
                    }
                  >
                    <span className="arki-spill-drop" />
                  </span>
                ))}
            </div>
            <div className="arki-hero-inner">
              <div className="arki-hero-copy rise-a">
                <span className="arki-hero-eyebrow">{hero.badge}</span>
                <h1 className="arki-hero-title">
                  {hero.title_before} <em>{hero.title_highlight}</em>{" "}
                  {hero.title_after}
                </h1>
                <p className="arki-hero-caption" aria-live="polite">
                  <span key={shownSlide}>
                    {String(shownSlide + 1).padStart(2, "0")} —{" "}
                    {heroSlides[shownSlide].label}
                  </span>
                </p>
                <p className="arki-hero-desc">{hero.description}</p>
                <div className="arki-hero-actions">
                  <a
                    href="#services"
                    className="arki-btn-primary"
                    onClick={(e) => {
                      e.preventDefault();
                      navTo("services");
                    }}
                  >
                    {hero.primary_cta}
                  </a>
                  <a
                    href="#contact"
                    className="arki-btn-ghost"
                    onClick={(e) => {
                      e.preventDefault();
                      navTo("contact");
                    }}
                  >
                    {hero.secondary_cta}
                  </a>
                </div>
                <p className="arki-hero-note">
                  <strong>{hero.stat_value}</strong>
                  {hero.stat_label} · {hero.chip_title}
                </p>
                <div className="arki-hero-dots">
                  {heroSlides.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      className={i === shownSlide ? "on" : undefined}
                      aria-label={"Show " + s.label}
                      aria-pressed={i === shownSlide}
                      onClick={() => setSlide(i)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </header>

          {/* ---------------- SERVICES ---------------- */}
          <section id="services" className="arki-section arki-section-white">
            <div className="arki-container">
              <div className="arki-head-center reveal">
                <span className="arki-eyebrow" style={{ color: "#1195B2" }}>
                  {content.services.eyebrow}
                </span>
                <h2 className="arki-h2" style={{ margin: "12px 0 14px" }}>
                  {content.services.title}
                </h2>
                <p className="arki-lead">{content.services.lead}</p>
              </div>
              <div className="arki-svc-panels">
                {services.map((svc, i) => {
                  const on = i === svcActive;
                  return (
                    <article
                      key={i}
                      className={
                        "arki-svc-panel reveal" + (on ? " is-active" : "")
                      }
                      style={{ "--i": i } as CSSProperties}
                      onMouseEnter={() => setSvcActive(i)}
                      onPointerMove={followPointer}
                    >
                      <img
                        className="arki-svc-panel-img"
                        src={photoFor(svc, i)}
                        alt=""
                        loading="lazy"
                      />
                      <span className="arki-svc-panel-shade" />
                      <button
                        type="button"
                        className="arki-svc-panel-tab"
                        aria-expanded={on}
                        aria-controls={"arki-svc-body-" + i}
                        onClick={() => setSvcActive(i)}
                      >
                        <span className="arki-svc-panel-num">{svc.num}</span>
                        <span className="arki-svc-panel-name">
                          {svc.short || svc.title}
                        </span>
                      </button>
                      <div
                        className="arki-svc-panel-body"
                        id={"arki-svc-body-" + i}
                        aria-hidden={!on}
                      >
                        <span className="arki-svc-panel-icon">
                          <Icon paths={svc.iconPaths} />
                        </span>
                        <h3>{svc.title}</h3>
                        <p>{svc.subtitle}</p>
                        <ul>
                          {svc.provides.slice(0, 3).map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          className="arki-svc-panel-more"
                          tabIndex={on ? 0 : -1}
                          onClick={() => go(i)}
                        >
                          Learn more
                          <span className="arki-svc-panel-more-icon">
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2.5}
                            >
                              <path d="M5 12h14m-6-6 6 6-6 6" />
                            </svg>
                          </span>
                        </button>
                      </div>
                      {on && (
                        <span
                          key={"p" + svcActive}
                          className="arki-svc-panel-progress"
                          onAnimationEnd={() =>
                            setSvcActive((a) => (a + 1) % services.length)
                          }
                        />
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ---------------- ABOUT ---------------- */}
          <section id="about" className="arki-about">
            <div className="arki-about-lux">
              <div className="arki-about-glow" aria-hidden="true" />
              <div className="arki-container">
                <div className="arki-about-lux-head reveal">
                  <h2 className="arki-h2 arki-about-h2">{about.heading}</h2>
                  <div className="arki-about-ornament" aria-hidden="true">
                    <span />
                  </div>
                </div>

                <div className="arki-flip-grid">
                  {ABOUT_CARDS.map((card, i) => (
                    <div
                      key={card.title}
                      className={
                        "arki-flip-card reveal tone-" +
                        card.tone +
                        (flip[i] ? " flipped" : "")
                      }
                      style={{ "--i": i } as CSSProperties}
                      role="button"
                      tabIndex={0}
                      aria-pressed={flip[i]}
                      aria-label={card.title}
                      onClick={() => tapFlip(i)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          flipCard(i);
                        }
                      }}
                    >
                      <div className="arki-flip-inner">
                        <div className="arki-flip-front">
                          <img
                            className="arki-flip-photo"
                            src={card.photo}
                            alt=""
                            loading="lazy"
                          />
                          <span className="arki-flip-shade" />
                          <span className="arki-flip-sheen" />
                          <span className="arki-flip-num">0{i + 1}</span>
                          <div className="arki-flip-front-body">
                            <span className="arki-flip-icon">
                              <card.Mark />
                            </span>
                            <h3>{card.title}</h3>
                            <span className="arki-flip-tap">
                              <TapFlipIcon />
                              <span className="mouse">Hover to discover</span>
                              <span className="touch">Tap to discover</span>
                            </span>
                          </div>
                        </div>
                        <div className="arki-flip-back">
                          <span
                            className="arki-flip-back-mark"
                            aria-hidden="true"
                          >
                            <card.Mark s={190} />
                          </span>
                          <span className="arki-flip-back-num">0{i + 1}</span>
                          <h3>{card.title}</h3>
                          <span className="arki-flip-rule" />
                          {i === 0 && <p>{about.mission}</p>}
                          {i === 1 && <p>{about.vision}</p>}
                          {i === 2 && (
                            <ul>
                              {about.values.map((v, k) => (
                                <li key={k}>
                                  <strong>{v.name}:</strong> {v.text}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="arki-section">
              <div className="arki-container">
                <div className="arki-story">
                  <div className="arki-story-media reveal">
                    <span className="arki-story-dots" aria-hidden="true" />
                    <div className="arki-story-main">
                      <img src={mediaUrl(about.image)} alt="" />
                    </div>
                    <div className="arki-story-small" aria-hidden="true">
                      <img src="/arki-gallery-2.webp" alt="" loading="lazy" />
                    </div>
                    <div className="arki-story-seal" aria-hidden="true">
                      <svg viewBox="0 0 120 120">
                        <defs>
                          <path
                            id="arki-seal-path"
                            d="M60,60 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0"
                          />
                        </defs>
                        <text>
                          <textPath href="#arki-seal-path" textLength="290">
                            ARKI · ENVIRONMENTAL SERVICES · SAFE WATER ·
                          </textPath>
                        </text>
                      </svg>
                      <span className="arki-story-seal-drop">
                        <svg
                          width="22"
                          height="22"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M12 3c3 4 5.5 7 5.5 10.5a5.5 5.5 0 1 1-11 0C6.5 10 9 7 12 3z" />
                        </svg>
                      </span>
                    </div>
                  </div>
                  <div className="reveal d1">
                    <span className="arki-eyebrow" style={{ color: "#56B947" }}>
                      {about.eyebrow}
                    </span>
                    <h2 className="arki-story-title">
                      {about.title_before} <em>{about.title_highlight}</em>{" "}
                      {about.title_after}
                    </h2>
                    {about.paragraphs.map((text, i) => (
                      <p key={i} className="arki-story-p">
                        {text}
                      </p>
                    ))}
                    <div className="arki-story-checks">
                      {about.checks.map((chk, i) => (
                        <span key={i} className="arki-story-check">
                          <span className="arki-story-check-icon">
                            <CheckIcon />
                          </span>
                          {chk}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ---------------- PHOTO BAND (parallax) ---------------- */}
          <section className="arki-band" aria-label="Our mission">
            <div
              className="arki-band-bg"
              data-parallax="0.22"
              aria-hidden="true"
            >
              <img src="/arki-band.webp" alt="" loading="lazy" />
            </div>
            <div className="arki-band-shade" aria-hidden="true" />
            <div className="arki-band-inner reveal">
              <span className="arki-band-eyebrow">Our mission</span>
              <p className="arki-band-text">{about.mission}</p>
            </div>
          </section>

          {/* ---------------- WHY CHOOSE ---------------- */}
          <section id="why" className="arki-why">
            <div className="arki-why-blob-1" />
            <div className="arki-why-blob-2" />
            <div className="arki-container" style={{ position: "relative" }}>
              <div className="arki-why-head reveal">
                <span className="arki-why-eyebrow">{advantages.eyebrow}</span>
                <h2 className="arki-why-h2">{advantages.title}</h2>
                <p className="arki-why-lead">{advantages.lead}</p>
              </div>
              <div className="arki-why-grid">
                {advantages.items.map((adv, i) => (
                  <div
                    key={i}
                    className="arki-adv-card reveal"
                    style={{ "--i": i } as CSSProperties}
                  >
                    <span className="arki-adv-icon">
                      <Icon
                        paths={(ICONS[adv.icon] ?? ICONS["check-circle"]).paths}
                      />
                    </span>
                    <h3>{adv.title}</h3>
                    <p>{adv.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ---------------- HOW IT WORKS ---------------- */}
          <section id="how" className="arki-section arki-section-white">
            <div className="arki-container">
              <div className="arki-how-head reveal">
                <span className="arki-eyebrow" style={{ color: "#1195B2" }}>
                  {process.eyebrow}
                </span>
                <h2 className="arki-h2" style={{ margin: "12px 0 14px" }}>
                  {process.title}
                </h2>
                <p className="arki-lead">{process.lead}</p>
              </div>
              <div className="arki-how-grid">
                <div className="arki-how-line" />
                {process.steps.map((step, i) => (
                  <div
                    key={i}
                    className="arki-how-step reveal"
                    style={{ "--i": i } as CSSProperties}
                  >
                    <span
                      className="arki-how-num"
                      style={{ animationDelay: i * 0.8 + "s" }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ---------------- GALLERY ---------------- */}
          <section id="gallery" className="arki-section arki-section-white">
            <div className="arki-container">
              <div className="arki-head-center reveal">
                <span className="arki-eyebrow" style={{ color: "#56B947" }}>
                  {gallery.eyebrow}
                </span>
                <h2 className="arki-h2" style={{ margin: "12px 0 14px" }}>
                  {gallery.title}
                </h2>
                <p className="arki-lead">{gallery.lead}</p>
              </div>
              <div className="arki-gallery-grid">
                {gallery.images.map((img, i) => (
                  <figure
                    key={i}
                    className="arki-gallery-item reveal"
                    style={{ "--i": i } as CSSProperties}
                  >
                    <img src={mediaUrl(img.src)} alt={img.alt} loading="lazy" />
                    {img.alt && <figcaption>{img.alt}</figcaption>}
                  </figure>
                ))}
              </div>
            </div>
          </section>

          {/* ---------------- CONTACT ---------------- */}
          <section id="contact" className="arki-contact">
            <div className="arki-contact-grid">
              <div className="arki-contact-info reveal">
                <div className="arki-contact-info-blob" />
                <span
                  className="arki-eyebrow"
                  style={{ color: "#8BD97A", position: "relative" }}
                >
                  {contact.eyebrow}
                </span>
                <h2>{contact.title}</h2>
                <p className="arki-contact-info-lead">{contact.lead}</p>
                <div className="arki-contact-rows">
                  <div className="arki-contact-row">
                    <span className="arki-contact-row-icon">
                      <svg
                        width="21"
                        height="21"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.25a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z" />
                      </svg>
                    </span>
                    <span>
                      <span className="arki-contact-row-label">
                        {contact.phone_label}
                      </span>
                      <a
                        href={telHref(contact.phone)}
                        className="arki-contact-row-value"
                      >
                        {contact.phone}
                      </a>
                    </span>
                  </div>
                  <div className="arki-contact-row">
                    <span className="arki-contact-row-icon">
                      <svg
                        width="21"
                        height="21"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <path d="m3 7 9 6 9-6" />
                      </svg>
                    </span>
                    <span>
                      <span className="arki-contact-row-label">
                        {contact.emails_label}
                      </span>
                      {contact.emails.map((mail) => (
                        <a
                          key={mail}
                          href={"mailto:" + mail}
                          className="arki-contact-mail"
                        >
                          {mail}
                        </a>
                      ))}
                    </span>
                  </div>
                  <div className="arki-contact-row">
                    <span className="arki-contact-row-icon">
                      <svg
                        width="21"
                        height="21"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z" />
                        <circle cx="12" cy="10" r="2.5" />
                      </svg>
                    </span>
                    <span>
                      <span className="arki-contact-row-label">
                        {contact.address_label}
                      </span>
                      {contact.map_url ? (
                        <a
                          href={contact.map_url}
                          target="_blank"
                          rel="noopener"
                          className="arki-contact-address"
                        >
                          {contact.address}
                        </a>
                      ) : (
                        <span className="arki-contact-address">
                          {contact.address}
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="arki-contact-form reveal d1">
                <span className="arki-eyebrow" style={{ color: "#56B947" }}>
                  {contact.form_eyebrow}
                </span>
                <h2>{contact.form_title}</h2>
                <div className="arki-contact-fields">
                  <input
                    ref={fields.name}
                    type="text"
                    placeholder="Full Name"
                    className="arki-input arki-span2"
                  />
                  <input
                    ref={fields.email}
                    type="email"
                    placeholder="Email Address"
                    className="arki-input"
                  />
                  <input
                    ref={fields.phone}
                    type="tel"
                    placeholder="Phone"
                    className="arki-input"
                  />
                  <input
                    ref={fields.subject}
                    type="text"
                    placeholder="Subject"
                    className="arki-input arki-span2"
                  />
                  <input
                    ref={honeypot}
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="arki-hp"
                  />
                  <textarea
                    ref={fields.msg}
                    placeholder="Write a Message"
                    rows={5}
                    className="arki-textarea arki-span2"
                  />
                  <button className="arki-send-btn" onClick={sendMsg}>
                    {sending ? "Sending…" : "Send a Message"}
                  </button>
                  {formNote && (
                    <p
                      className="arki-form-note"
                      style={{ color: formNote.color }}
                    >
                      {formNote.text}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* ================= SERVICE DETAIL ================= */}
      {current && (
        <div>
          <section className="arki-detail-hero">
            <img
              className="arki-detail-hero-photo"
              src={photoFor(current, page ?? 0)}
              alt=""
              data-parallax="0.25"
            />
            <div className="arki-detail-hero-blob-1" />
            <div className="arki-detail-hero-blob-2" />
            <div className="arki-detail-hero-inner rise-detail">
              <a className="arki-detail-back" onClick={() => navTo("services")}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path d="M19 12H5m6 6-6-6 6-6" />
                </svg>
                Back to Services
              </a>
              <span className="arki-detail-icon">
                <Icon paths={current.iconPaths} />
              </span>
              <h1 className="arki-detail-title">{current.title}</h1>
              <p className="arki-detail-subtitle">{current.subtitle}</p>
            </div>
          </section>
          <section className="arki-detail-body">
            <div className="arki-detail-wrap">
              <div className="arki-detail-card rise-detail-d1">
                <h2>What We Provide</h2>
                <div className="arki-detail-provides">
                  {current.provides.map((item, i) => (
                    <span key={i} className="arki-detail-provide">
                      <span className="arki-detail-provide-icon">
                        <CheckIcon w={14} />
                      </span>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div className="arki-detail-benefits reveal">
                <h2>Key Benefits</h2>
                <div className="arki-detail-benefits-grid">
                  {current.benefits.map((item, i) => (
                    <span key={i} className="arki-detail-benefit">
                      <span className="arki-detail-benefit-icon">
                        <CheckIcon w={13} />
                      </span>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              {current.code && (
                <SiteBooking
                  key={current.code}
                  serviceCode={current.code}
                  serviceName={current.short}
                  form={current.form ?? null}
                />
              )}
              <div className="arki-detail-cta reveal">
                <h2>{content.services.cta_title}</h2>
                <p>{content.services.cta_text}</p>
                <a
                  className="arki-detail-cta-btn"
                  onClick={() => navTo("contact")}
                >
                  Contact Us
                </a>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ---------------- FOOTER ---------------- */}
      <footer id="footer" className="arki-footer">
        <div className="arki-footer-inner">
          <div>
            <div className="arki-footer-brand">
              <span className="arki-footer-logo">
                <img src="/arki-logo.png" alt="ARKI logo" />
              </span>
              <span>
                <span className="arki-footer-name">{site.company_name}</span>
                <span className="arki-footer-sub">{site.tagline}</span>
              </span>
            </div>
            <p className="arki-footer-desc">{footer.description}</p>
            {(footer.facebook_url || footer.linkedin_url) && (
              <div className="arki-footer-socials">
                {footer.facebook_url && (
                  <a
                    href={footer.facebook_url}
                    target="_blank"
                    rel="noopener"
                    className="arki-footer-social"
                    aria-label="Facebook"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M14 9h3V6h-3c-2 0-3.5 1.5-3.5 3.5V12H8v3h2.5v7h3v-7H16l1-3h-3.5v-2c0-.6.4-1 .5-1z" />
                    </svg>
                  </a>
                )}
                {footer.linkedin_url && (
                  <a
                    href={footer.linkedin_url}
                    target="_blank"
                    rel="noopener"
                    className="arki-footer-social"
                    aria-label="LinkedIn"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M6.5 8.5H3.8V21h2.7V8.5zM5.1 7.3a1.6 1.6 0 1 0 0-3.3 1.6 1.6 0 0 0 0 3.3zM21 13.9c0-3.2-1.7-4.7-4-4.7-1.8 0-2.6 1-3.1 1.7V9.5h-2.7V21h2.7v-6.2c0-1.6.8-2.6 2.2-2.6 1.3 0 2.2.9 2.2 2.6V21H21v-7.1z" />
                    </svg>
                  </a>
                )}
              </div>
            )}
          </div>
          <div className="arki-footer-col">
            <h4>Quick Links</h4>
            <div className="arki-footer-links">
              <a className="arki-footer-link" onClick={() => navTo("top")}>
                Home
              </a>
              <a className="arki-footer-link" onClick={() => navTo("services")}>
                Services
              </a>
              <a className="arki-footer-link" onClick={() => navTo("about")}>
                About Us
              </a>
              <a className="arki-footer-link" onClick={() => navTo("contact")}>
                Contact
              </a>
            </div>
          </div>
          <div className="arki-footer-col">
            <h4>Our Services</h4>
            <div className="arki-footer-links">
              {services.map((svc, i) => (
                <a key={i} className="arki-footer-link" onClick={() => go(i)}>
                  {svc.short}
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="arki-footer-bottom">{footer.copyright}</div>
      </footer>
    </div>
  );
}
