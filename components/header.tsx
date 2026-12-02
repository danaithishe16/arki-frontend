"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  MapPinIcon,
  MailIcon,
  ClockIcon,
  MenuIcon,
  XIcon,
  ChevronDownIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const services = [
  { id: "water-cleaning-disinfection", name: "Water Tank & Pipeline Cleaning" },
  { id: "water-quality-monitoring", name: "Water Quality Monitoring" },
  { id: "consultancy-services", name: "WASH Consultancy Services" },
  { id: "facility-management", name: "Facility Management" },
  {
    id: "construction-rehabilitation",
    name: "WASH Infrastructure Construction",
  },
];

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const pathname = usePathname();

  const scrollToSection = (sectionId: string) => {
    if (pathname !== "/") {
      // If not on home page, navigate to home first
      window.location.href = `/#${sectionId}`;
    } else {
      // If on home page, scroll to section
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Top Bar */}
      <div className="bg-[#7CB342] text-primary-foreground py-3 px-4">
        <div className="container mx-auto flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex flex-wrap items-center gap-4 md:gap-6">
            <div className="flex items-center gap-2">
              <MapPinIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Addis Ababa, Ethiopia</span>
              <span className="sm:hidden">Addis Ababa</span>
            </div>
            <div className="flex items-center gap-2">
              <MailIcon className="h-4 w-4" />
              <span>info@arkienviromentalservice.com</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ClockIcon className="h-4 w-4" />
            <span className="hidden sm:inline">
              Mon - Sun 8:00 AM to 6:00 PM
            </span>
            <span className="sm:hidden">Mon-Sun 8am-6pm</span>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-50 bg-background border-b border-border shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => scrollToSection("home")}
              className="flex items-center gap-3 cursor-pointer bg-transparent border-none p-0"
            >
              <Image
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/logo-gwd45OQyxQ5bkCkegtGsrdzgZXUIEa.jpg"
                alt="ARKI Environmental Services Logo"
                width={60}
                height={60}
                className="h-14 w-14 object-contain"
              />
              <div>
                <h1 className="text-2xl font-bold text-primary">ARKI</h1>
                <p className="text-xs text-muted-foreground">
                  Environmental Services
                </p>
              </div>
            </button>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-8">
              <button
                onClick={() => scrollToSection("home")}
                className="text-foreground hover:text-primary font-medium transition-all duration-300 hover:scale-105 bg-transparent border-none cursor-pointer"
              >
                Home
              </button>

              <div
                className="relative"
                onMouseEnter={() => setServicesDropdownOpen(true)}
                onMouseLeave={() => setServicesDropdownOpen(false)}
              >
                <button className="text-foreground hover:text-primary font-medium transition-all duration-300 hover:scale-105 flex items-center gap-1">
                  Services
                  <ChevronDownIcon
                    className={`h-4 w-4 transition-transform duration-300 ${servicesDropdownOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {servicesDropdownOpen && (
                  <div className="absolute top-full left-0 mt-2 w-72 bg-background border border-border rounded-lg shadow-xl py-2 animate-fadeInUp">
                    {services.map((service) => (
                      <Link
                        key={service.id}
                        href={`/services/${service.id}`}
                        className="block px-4 py-3 text-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                        onClick={() => setServicesDropdownOpen(false)}
                      >
                        {service.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => scrollToSection("about")}
                className="text-foreground hover:text-primary font-medium transition-all duration-300 hover:scale-105 bg-transparent border-none cursor-pointer"
              >
                About
              </button>
              <button
                onClick={() => scrollToSection("how-it-works")}
                className="text-foreground hover:text-primary font-medium transition-all duration-300 hover:scale-105 bg-transparent border-none cursor-pointer"
              >
                How It Works
              </button>
              <button
                onClick={() => scrollToSection("contact")}
                className="text-foreground hover:text-primary font-medium transition-all duration-300 hover:scale-105 bg-transparent border-none cursor-pointer"
              >
                Contact
              </button>
            </nav>

            {/* CTA & Phone */}
            <div className="hidden lg:flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-muted-foreground">
                  Need water services?
                </p>
                <a
                  href="tel:+251911330007"
                  className="text-lg font-bold text-primary hover:text-accent transition-colors"
                >
                  +251 911330007
                </a>
              </div>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="lg:hidden p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <XIcon className="h-6 w-6" />
              ) : (
                <MenuIcon className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-border bg-background animate-slideInLeft">
            <nav className="container mx-auto px-4 py-4 flex flex-col gap-4">
              <button
                onClick={() => scrollToSection("home")}
                className="text-foreground hover:text-primary font-medium transition-colors py-2 text-left bg-transparent border-none cursor-pointer"
              >
                Home
              </button>

              <div>
                <button
                  onClick={() => setServicesDropdownOpen(!servicesDropdownOpen)}
                  className="text-foreground hover:text-primary font-medium transition-colors py-2 flex items-center justify-between w-full"
                >
                  Services
                  <ChevronDownIcon
                    className={`h-4 w-4 transition-transform duration-300 ${servicesDropdownOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {servicesDropdownOpen && (
                  <div className="pl-4 mt-2 space-y-2 animate-fadeInUp">
                    {services.map((service) => (
                      <Link
                        key={service.id}
                        href={`/services/${service.id}`}
                        className="block text-sm text-muted-foreground hover:text-primary transition-colors py-2"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setServicesDropdownOpen(false);
                        }}
                      >
                        {service.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => scrollToSection("about")}
                className="text-foreground hover:text-primary font-medium transition-colors py-2 text-left bg-transparent border-none cursor-pointer"
              >
                About
              </button>
              <button
                onClick={() => scrollToSection("how-it-works")}
                className="text-foreground hover:text-primary font-medium transition-colors py-2 text-left bg-transparent border-none cursor-pointer"
              >
                How It Works
              </button>
              <button
                onClick={() => scrollToSection("contact")}
                className="text-foreground hover:text-primary font-medium transition-colors py-2 text-left bg-transparent border-none cursor-pointer"
              >
                Contact
              </button>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
