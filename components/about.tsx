"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2Icon, Users, Target, Eye, Heart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  "Integrity & Honesty",
  "Excellence in Service",
  "Safety Priority",
  "Eco-Friendly Methods",
];

export default function About() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("animate-fadeInUp");
          }
        });
      },
      { threshold: 0.1 },
    );

    const cards = sectionRef.current?.querySelectorAll(".mission-card");
    cards?.forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, []);

  return (
    <section id="about" className="py-20 md:py-28" ref={sectionRef}>
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4">
            About Our Company
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card
            className="mission-card opacity-0 border-2 hover:border-primary transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 hover:rotate-1 group bg-gradient-to-br from-white to-accent/5"
            style={{ animationDelay: "0.1s" }}
          >
            <CardHeader className="text-center">
              <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-4 group-hover:scale-125 group-hover:rotate-12 transition-all duration-500">
                <Target className="h-8 w-8 text-primary group-hover:text-accent transition-colors" />
              </div>
              <CardTitle className="text-lg text-primary group-hover:scale-105 transition-transform">
                Our Mission
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-sm text-muted-foreground leading-relaxed">
                To deliver high-quality, professional, and sustainable services
                in water, sanitation, and environmental management through
                innovation, technical excellence, and partnerships that promote
                public health
              </p>
            </CardContent>
          </Card>

          <Card
            className="mission-card opacity-0 border-2 hover:border-primary transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 hover:rotate-1 group bg-gradient-to-br from-white to-primary/5"
            style={{ animationDelay: "0.2s" }}
          >
            <CardHeader className="text-center">
              <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-4 group-hover:scale-125 group-hover:rotate-12 transition-all duration-500">
                <Eye className="h-8 w-8 text-primary group-hover:text-accent transition-colors" />
              </div>
              <CardTitle className="text-lg text-primary group-hover:scale-105 transition-transform">
                Our Vision
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-sm text-muted-foreground leading-relaxed">
                To become Ethiopia's leading provider of sustainable water and
                environmental management solutions, contributing to healthier
                communities and resilient urban systems
              </p>
            </CardContent>
          </Card>

          <Card
            className="mission-card opacity-0 border-2 hover:border-primary transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 hover:rotate-1 group bg-gradient-to-br from-white to-accent/5"
            style={{ animationDelay: "0.3s" }}
          >
            <CardHeader className="text-center">
              <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-4 group-hover:scale-125 group-hover:rotate-12 transition-all duration-500">
                <Heart className="h-8 w-8 text-primary group-hover:text-accent transition-colors" />
              </div>
              <CardTitle className="text-lg text-primary group-hover:scale-105 transition-transform">
                Our Values
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-muted-foreground space-y-1 leading-relaxed">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary"></span>
                  Integrity: Committed to ethical practices and transparent
                  operations.
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary"></span>
                  Quality: Delivering services that meet or exceed standards.
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary"></span>
                  Sustainability: Promoting long-term, environmentally sound
                  solutions
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary"></span>
                  Professionalism: Upholding high technical and operational
                  competence.
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary"></span>
                  Collaboration: Building partnerships with clients,
                  communities, and institutions.
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="relative animate-float">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl">
              <img
                src="/water-treatment-facility-professionals.jpg"
                alt="ARKI water management team"
                className="w-full h-[400px] md:h-[600px] object-cover"
              />
            </div>
            {/* Stats Card with animated entrance */}
            <div className="absolute -bottom-8 -right-4 md:-bottom-12 md:-right-8 bg-accent text-accent-foreground p-6 md:p-8 rounded-xl shadow-xl animate-scaleIn">
              <div className="text-4xl md:text-5xl font-bold mb-2">100%</div>
              <div className="text-sm md:text-base font-semibold">
                Compliant
              </div>
            </div>
          </div>

          {/* Content */}
          <div>
            <p className="text-primary font-semibold text-lg mb-2">About Us</p>
            <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              Leading <span className="text-primary">Water Management</span> in
              Ethiopia
            </h2>
            <p className="text-muted-foreground text-lg leading-relaxed mb-6">
              Arki Environmental Services PLC is a dynamic and multidisciplinary
              company dedicated to delivering safe, sustainable, and innovative
              water and environmental solutions. The company was established to
              fill the critical gap in ensuring the cleanliness, safety, and
              sustainability of water storage, distribution systems, and
              environmental infrastructure in Ethiopia.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-8">
              Arki operates with a strong technical, managerial, and
              administrative foundation, ensuring the highest standards of
              service delivery, compliance, and professionalism. The company’s
              core philosophy is built on three principles quality, reliability,
              and sustainability ensuring that clients receive services that not
              only meet but exceed national and international water and
              sanitation standards.
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-8">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center gap-3 group">
                  <CheckCircle2Icon className="h-6 w-6 text-primary flex-shrink-0 group-hover:text-accent transition-colors group-hover:scale-110 transition-transform" />
                  <span className="text-foreground font-medium">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
