"use client";

import { useEffect, useRef, useState } from "react";
import "./arki-site.css";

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

const ABOUT_CHECKS = [
  "Integrity & Honesty",
  "Excellence in Service",
  "Safety Priority",
  "Eco-Friendly Methods",
];

const ADVANTAGES = [
  {
    title: "Specialized Expertise",
    iconPaths: ["M9 12l2 2 4-4", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z"],
    text: "Combining engineering know-how with environmental health standards, we ensure safe and compliant water management solutions",
  },
  {
    title: "Certified SOPs",
    iconPaths: [
      "M12 2l2.4 4.9 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8L12 2z",
    ],
    text: "Following national and international standards including ES 583/2015 and WHO guidelines for water quality and sanitation",
  },
  {
    title: "Safety First",
    iconPaths: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
    text: "Adherence to Occupational Health & Safety protocols to protect both workers and clients during all operations",
  },
  {
    title: "Quality Assurance",
    iconPaths: [
      "M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10z",
      "M8.5 14 7 22l5-3 5 3-1.5-8",
    ],
    text: "Rigorous quality control at every stage, from initial assessment to final testing and certification of services",
  },
  {
    title: "Experienced Team",
    iconPaths: [
      "M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2",
      "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
      "M21 21v-2a4 4 0 0 0-3-3.9",
      "M16 3.1a4 4 0 0 1 0 7.8",
    ],
    text: "Professional team with years of experience in water management, sanitation, and environmental infrastructure",
  },
  {
    title: "Eco-Friendly Practices",
    iconPaths: [
      "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8a10 10 0 0 1-10 10z",
      "M2 21c0-3 1.9-5.5 5.5-6",
    ],
    text: "Sustainable and environmentally responsible methods that promote long-term water conservation and public health",
  },
];

const STEPS = [
  {
    num: "01",
    delay: "0s",
    title: "Assessment & Consultation",
    text: "Our team conducts a thorough assessment of your water systems and provides expert consultation on the best solutions.",
  },
  {
    num: "02",
    delay: "0.8s",
    title: "Service Implementation",
    text: "We implement our professional services using certified methods and eco-friendly products following international standards.",
  },
  {
    num: "03",
    delay: "1.6s",
    title: "Quality Assurance",
    text: "Complete testing and quality verification to ensure optimal water quality, with ongoing maintenance support.",
  },
];

const GALLERY = [
  "/arki-gallery-1.webp",
  "/arki-gallery-2.webp",
  "/arki-gallery-3.webp",
];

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

export default function ArkiSite() {
  const [scrolled, setScrolled] = useState(false);
  const [page, setPage] = useState<number | null>(null);
  const [svcOpen, setSvcOpen] = useState(false);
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

  const formEndpoint = ""; // empty => open the visitor's email app addressed to both ARKI emails

  /* ---- scroll-shrink nav ---- */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* ---- scroll-reveal (IntersectionObserver mirrors animation-timeline: view()) ---- */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>(".reveal"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            // Set inline styles (not a class) so a later React re-render that
            // rewrites className — e.g. a flip card toggling `flipped` — cannot
            // wipe the revealed state and make the element disappear.
            const el = e.target as HTMLElement;
            el.style.opacity = "1";
            el.style.transform = "none";
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [page]);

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

  const sendMsg = async () => {
    const data = {
      name: fields.name.current?.value || "",
      email: fields.email.current?.value || "",
      phone: fields.phone.current?.value || "",
      subject:
        fields.subject.current?.value || "Service Inquiry — ARKI Website",
      message: fields.msg.current?.value || "",
    };
    if (!formEndpoint) {
      const body = encodeURIComponent(
        "Name: " +
          data.name +
          "\nEmail: " +
          data.email +
          "\nPhone: " +
          data.phone +
          "\n\n" +
          data.message,
      );
      window.location.href =
        "mailto:yosephkebede@arkienvironmentalservice.com,danieltesfaye@arkienvironmentalservice.com?subject=" +
        encodeURIComponent(data.subject) +
        "&body=" +
        body;
      return;
    }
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
        body: JSON.stringify(data),
      });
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

  const current = page === null ? null : SERVICES[page];

  return (
    <div className="arki-root" ref={rootRef}>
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
              Addis Ababa, Ethiopia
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
              info@arkienvironmentalservice.com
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
            Mon - Sun 8:00 AM to 8:00 PM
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
              <span className="arki-brand-name">ARKI</span>
              <span className="arki-brand-sub">Environmental Services</span>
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
                    {SERVICES.map((svc, i) => (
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
          <a href="tel:+251911330007" className="arki-nav-phone">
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
              <span className="arki-nav-phone-label">Need water service?</span>
              <span className="arki-nav-phone-num">+251 911330007</span>
            </span>
          </a>
          <a href="/login" className="arki-nav-login" aria-label="Staff sign in">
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
          {SERVICES.map((svc, i) => (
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
          <a href="tel:+251911330007" className="arki-mobile-phone">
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
            +251 911330007
          </a>
        </div>
      </nav>

      {/* ================= HOME ================= */}
      {page === null && (
        <>
          {/* ---------------- HERO ---------------- */}
          <header id="top" className="arki-hero">
            <div className="arki-hero-blob-1" />
            <div className="arki-hero-blob-2" />
            <div className="arki-hero-inner">
              <div className="rise-a">
                <span className="arki-hero-badge">
                  <span className="arki-hero-badge-dot" />
                  Professional Commitment to Quality and Compliance
                </span>
                <h1 className="arki-hero-title">
                  ARKI <span className="arki-grad">Environmental</span> Services
                </h1>
                <p className="arki-hero-desc">
                  Committed to expanding its footprint in the WASH and
                  environmental sector through innovation, digital solutions,
                  and strategic partnerships.
                </p>
                <div className="arki-hero-actions">
                  <a
                    href="#services"
                    className="arki-btn-primary"
                    onClick={(e) => {
                      e.preventDefault();
                      navTo("services");
                    }}
                  >
                    Explore Our Services
                  </a>
                  <a
                    href="#contact"
                    className="arki-btn-ghost"
                    onClick={(e) => {
                      e.preventDefault();
                      navTo("contact");
                    }}
                  >
                    Contact the Team
                  </a>
                </div>
              </div>
              <div className="arki-hero-media rise-b">
                <div className="arki-hero-media-frame" />
                <div className="arki-hero-media-img">
                  <img src="/arki-hero.webp" alt="" />
                </div>
                <div className="arki-hero-badge-float">
                  <span className="big">100%</span>
                  <span className="small">Compliant</span>
                </div>
                <div className="arki-hero-chip">
                  <span className="arki-hero-chip-icon">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  </span>
                  <span className="arki-hero-chip-text">
                    Certified &amp; Safe
                    <br />
                    <span>National &amp; WHO standards</span>
                  </span>
                </div>
              </div>
            </div>
          </header>

          {/* ---------------- SERVICES ---------------- */}
          <section id="services" className="arki-section arki-section-white">
            <div className="arki-container">
              <div className="arki-head-center reveal">
                <span className="arki-eyebrow" style={{ color: "#1195B2" }}>
                  What We Offer
                </span>
                <h2 className="arki-h2" style={{ margin: "12px 0 14px" }}>
                  Our Services
                </h2>
                <p className="arki-lead">
                  Comprehensive water and environmental solutions to safeguard
                  public health and promote sustainability
                </p>
              </div>
              <div className="arki-services-grid">
                {SERVICES.map((svc, i) => (
                  <div key={i} className="arki-svc-card reveal">
                    <span className="arki-svc-card-bar" />
                    <span className="arki-svc-card-num">{svc.num}</span>
                    <span className="arki-svc-card-icon">
                      <Icon paths={svc.iconPaths} />
                    </span>
                    <h3 className="arki-svc-card-title">{svc.title}</h3>
                    <p className="arki-svc-card-text">{svc.subtitle}</p>
                    <a className="arki-svc-card-more" onClick={() => go(i)}>
                      Learn more{" "}
                      <span className="arki-svc-card-more-icon">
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
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ---------------- ABOUT ---------------- */}
          <section id="about" className="arki-section arki-about">
            <div className="arki-container">
              <h2 className="arki-h2 arki-about-h2 reveal">
                About Our Company
              </h2>

              <div className="arki-flip-grid">
                {/* Mission */}
                <div
                  className={
                    "arki-flip-card reveal" + (flip[0] ? " flipped" : "")
                  }
                  onClick={() => flipCard(0)}
                >
                  <div className="arki-flip-inner">
                    <div
                      className="arki-flip-front"
                      style={{ borderTop: "4px solid #1195B2" }}
                    >
                      <span
                        className="arki-flip-icon"
                        style={{
                          background: "rgba(17,149,178,0.1)",
                          color: "#1195B2",
                        }}
                      >
                        <svg
                          width="34"
                          height="34"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <circle cx="12" cy="12" r="9" />
                          <circle cx="12" cy="12" r="4.5" />
                          <circle cx="12" cy="12" r="1" fill="currentColor" />
                        </svg>
                      </span>
                      <h3>Our Mission</h3>
                      <span
                        className="arki-flip-tap"
                        style={{ color: "#1195B2" }}
                      >
                        <TapFlipIcon />
                        Tap to flip
                      </span>
                    </div>
                    <div
                      className="arki-flip-back"
                      style={{
                        background: "linear-gradient(150deg, #0E7D96, #1195B2)",
                      }}
                    >
                      <h3>Our Mission</h3>
                      <p>
                        To deliver high quality, professional, and sustainable
                        services in water, sanitation, and environmental
                        management through innovation, technical excellence, and
                        partnerships that promote public health
                      </p>
                    </div>
                  </div>
                </div>

                {/* Vision */}
                <div
                  className={
                    "arki-flip-card reveal d1" + (flip[1] ? " flipped" : "")
                  }
                  onClick={() => flipCard(1)}
                >
                  <div className="arki-flip-inner">
                    <div
                      className="arki-flip-front"
                      style={{ borderTop: "4px solid #56B947" }}
                    >
                      <span
                        className="arki-flip-icon"
                        style={{
                          background: "rgba(86,185,71,0.12)",
                          color: "#4FB33F",
                        }}
                      >
                        <svg
                          width="34"
                          height="34"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      </span>
                      <h3>Our Vision</h3>
                      <span
                        className="arki-flip-tap"
                        style={{ color: "#4FB33F" }}
                      >
                        <TapFlipIcon />
                        Tap to flip
                      </span>
                    </div>
                    <div
                      className="arki-flip-back"
                      style={{
                        background: "linear-gradient(150deg, #3E9A32, #56B947)",
                      }}
                    >
                      <h3>Our Vision</h3>
                      <p style={{ color: "rgba(255,255,255,0.94)" }}>
                        To become Ethiopia&apos;s leading provider of
                        sustainable water and environmental management
                        solutions, contributing to healthier communities and
                        resilient urban systems
                      </p>
                    </div>
                  </div>
                </div>

                {/* Values */}
                <div
                  className={
                    "arki-flip-card reveal d2" + (flip[2] ? " flipped" : "")
                  }
                  onClick={() => flipCard(2)}
                >
                  <div className="arki-flip-inner">
                    <div
                      className="arki-flip-front"
                      style={{ borderTop: "4px solid #0B3540" }}
                    >
                      <span
                        className="arki-flip-icon"
                        style={{
                          background: "rgba(11,53,64,0.08)",
                          color: "#0B3540",
                        }}
                      >
                        <svg
                          width="34"
                          height="34"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path d="M12 21C7 17 3 13.5 3 9.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 3.5c0 4-4 7.5-9 11.5z" />
                        </svg>
                      </span>
                      <h3>Our Values</h3>
                      <span
                        className="arki-flip-tap"
                        style={{ color: "#0B3540" }}
                      >
                        <TapFlipIcon />
                        Tap to flip
                      </span>
                    </div>
                    <div
                      className="arki-flip-back"
                      style={{
                        background: "linear-gradient(150deg, #0B3540, #14505F)",
                        padding: "30px 28px",
                        gap: "12px",
                      }}
                    >
                      <h3>Our Values</h3>
                      <ul>
                        <li>
                          <strong>Integrity:</strong> Committed to ethical
                          practices and transparent operations
                        </li>
                        <li>
                          <strong>Quality:</strong> Delivering services that
                          meet or exceed standards
                        </li>
                        <li>
                          <strong>Sustainability:</strong> Promoting long term,
                          environmentally sound solutions
                        </li>
                        <li>
                          <strong>Professionalism:</strong> Upholding high
                          technical and operational competence
                        </li>
                        <li>
                          <strong>Collaboration:</strong> Building partnerships
                          with clients, communities, and institutions
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div className="arki-about-split">
                <div className="arki-about-media reveal">
                  <div className="arki-about-media-frame" />
                  <div className="arki-about-media-img">
                    <img src="/arki-about.webp" alt="" />
                  </div>
                </div>
                <div className="reveal d1">
                  <span className="arki-eyebrow" style={{ color: "#56B947" }}>
                    About Us
                  </span>
                  <h2 className="arki-about-title">
                    Leading{" "}
                    <span style={{ color: "#1195B2" }}>Water Management</span>{" "}
                    in Ethiopia
                  </h2>
                  <p className="arki-about-p" style={{ margin: "0 0 16px" }}>
                    Arki Environmental Services PLC is a dynamic and
                    multidisciplinary company dedicated to delivering safe,
                    sustainable, and innovative water and environmental
                    solutions. The company was established to fill the critical
                    gap in ensuring the cleanliness, safety, and sustainability
                    of water storage, distribution systems, and environmental
                    infrastructure in Ethiopia.
                  </p>
                  <p className="arki-about-p" style={{ margin: "0 0 28px" }}>
                    Arki operates with a strong technical, managerial, and
                    administrative foundation, ensuring the highest standards of
                    service delivery, compliance, and professionalism. The
                    company&apos;s core philosophy is built on three principles:
                    quality, reliability, and sustainability ensuring that
                    clients receive services that not only meet but exceed
                    national and international water and sanitation standards.
                  </p>
                  <div className="arki-about-checks">
                    {ABOUT_CHECKS.map((chk, i) => (
                      <span key={i} className="arki-about-check">
                        <span className="arki-about-check-icon">
                          <CheckIcon />
                        </span>
                        {chk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ---------------- WHY CHOOSE ---------------- */}
          <section className="arki-why">
            <div className="arki-why-blob-1" />
            <div className="arki-why-blob-2" />
            <div className="arki-container" style={{ position: "relative" }}>
              <div className="arki-why-head reveal">
                <span className="arki-why-eyebrow">Why Choose ARKI?</span>
                <h2 className="arki-why-h2">Our Key Advantages</h2>
                <p className="arki-why-lead">
                  Discover why leading organizations and communities across
                  Ethiopia trust ARKI Environmental Services for their water and
                  environmental management needs.
                </p>
              </div>
              <div className="arki-why-grid">
                {ADVANTAGES.map((adv, i) => (
                  <div key={i} className="arki-adv-card reveal">
                    <span className="arki-adv-icon">
                      <Icon paths={adv.iconPaths} />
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
                  Simple Process
                </span>
                <h2 className="arki-h2" style={{ margin: "12px 0 14px" }}>
                  How It Works
                </h2>
                <p className="arki-lead">
                  Our streamlined process ensures professional, efficient, and
                  reliable water management services
                </p>
              </div>
              <div className="arki-how-grid">
                <div className="arki-how-line" />
                {STEPS.map((step, i) => (
                  <div key={i} className="arki-how-step reveal">
                    <span
                      className="arki-how-num"
                      style={{ animationDelay: step.delay }}
                    >
                      {step.num}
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
                  Gallery
                </span>
                <h2 className="arki-h2" style={{ margin: "12px 0 14px" }}>
                  Our Recent Works
                </h2>
                <p className="arki-lead">
                  A look at completed cleaning, disinfection, and water
                  management projects across Ethiopia
                </p>
              </div>
              <div className="arki-gallery-grid">
                {GALLERY.map((src, i) => (
                  <div key={i} className="arki-gallery-item reveal">
                    <img src={src} alt="" />
                  </div>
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
                  Get in Touch with us
                </span>
                <h2>Contact with the Team</h2>
                <p className="arki-contact-info-lead">
                  Reach out to ARKI Environmental Services for professional
                  water and environmental management solutions tailored to your
                  needs.
                </p>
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
                        Have any questions?
                      </span>
                      <a
                        href="tel:+251911330007"
                        className="arki-contact-row-value"
                      >
                        Free: +251 911330007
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
                        Write a mail
                      </span>
                      <a
                        href="mailto:yosephkebede@arkienvironmentalservice.com"
                        className="arki-contact-mail"
                      >
                        yosephkebede@arkienvironmentalservice.com
                      </a>
                      <a
                        href="mailto:danieltesfaye@arkienvironmentalservice.com"
                        className="arki-contact-mail"
                      >
                        danieltesfaye@arkienvironmentalservice.com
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
                        <path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z" />
                        <circle cx="12" cy="10" r="2.5" />
                      </svg>
                    </span>
                    <span>
                      <span className="arki-contact-row-label">
                        Visit our location
                      </span>
                      <a
                        href="https://www.google.com/maps/search/?api=1&query=Abuki%20Building%2C%20Lemi%20Kura%20Sub%20City%2C%20Addis%20Ababa"
                        target="_blank"
                        rel="noopener"
                        className="arki-contact-address"
                      >
                        Addis Ababa, Lemi Kura Sub City Wereda 10, Abuki
                        Building 4th Floor
                      </a>
                    </span>
                  </div>
                </div>
              </div>

              <div className="arki-contact-form reveal d1">
                <span className="arki-eyebrow" style={{ color: "#56B947" }}>
                  Write Message
                </span>
                <h2>Send a Message</h2>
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
                  <textarea
                    ref={fields.msg}
                    placeholder="Write a Message"
                    rows={5}
                    className="arki-textarea arki-span2"
                  />
                  <button
                    className="arki-send-btn"
                    onClick={sendMsg}
                    title="Opens your email app addressed to both ARKI emails"
                  >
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
              <div className="arki-detail-cta reveal">
                <h2>Ready to Get Started?</h2>
                <p>
                  Contact us today to discuss how we can help with your water
                  and environmental management needs.
                </p>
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
      <footer className="arki-footer">
        <div className="arki-footer-inner">
          <div>
            <div className="arki-footer-brand">
              <span className="arki-footer-logo">
                <img src="/arki-logo.png" alt="ARKI logo" />
              </span>
              <span>
                <span className="arki-footer-name">ARKI</span>
                <span className="arki-footer-sub">
                  Environmental Services PLC
                </span>
              </span>
            </div>
            <p className="arki-footer-desc">
              Professional water management solutions for safe, hygienic water
              quality. Protecting public health across Ethiopia.
            </p>
            <div className="arki-footer-socials">
              <a
                href="#top"
                className="arki-footer-social"
                onClick={(e) => {
                  e.preventDefault();
                  navTo("top");
                }}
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
              <a
                href="#top"
                className="arki-footer-social"
                onClick={(e) => {
                  e.preventDefault();
                  navTo("top");
                }}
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
            </div>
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
              <a className="arki-footer-link" onClick={() => go(0)}>
                Water Storage Systems
              </a>
              <a className="arki-footer-link" onClick={() => go(3)}>
                Water Well Services
              </a>
              <a className="arki-footer-link" onClick={() => go(0)}>
                Disinfection Services
              </a>
              <a className="arki-footer-link" onClick={() => go(1)}>
                Quality Testing
              </a>
            </div>
          </div>
        </div>
        <div className="arki-footer-bottom">
          © 2025 ARKI Environmental Services. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
