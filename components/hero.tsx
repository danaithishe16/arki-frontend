'use client'

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRightIcon } from "lucide-react";

export default function Hero() {
  // Background images for the slider
  const backgroundImages = [
    "/water-quality.jpg",
    "/background1.jpg",
    "/background2.jpg",
    "/background3.jpg",
  ];
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % backgroundImages.length);
    }, 4000); // Change image every 4 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <section
      id="home"
      className="relative bg-linear-to-br from-blue-50 via-cyan-50 to-teal-50 text-foreground overflow-hidden"
    >
      {/* Background Image Slider */}
  <div className="absolute inset-0 opacity-60 transition-all duration-1000" style={{
        backgroundImage: `url('${backgroundImages[currentIndex]}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        transition: "background-image 1s ease-in-out"
      }} />

      <div className="container mx-auto px-4 py-24 md:py-32 lg:py-40 relative z-10">
        <div className="max-w-3xl">
          {/* <p
            className="text-primary font-semibold text-lg md:text-xl mb-4 tracking-wide animate-fadeInUp opacity-0"
            style={{ animationDelay: "0.1s", animationFillMode: "forwards" }}
          >
            Ethiopian Water Management Excellence
          </p> */}
          <h1
            className="text-4xl md:text-5xl lg:text-7xl font-bold mb-6 leading-tight text-balance animate-fadeInUp opacity-0"
            style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}
          >
            ARKI <span className="text-[#7CB342]">Environmental</span> Services
          </h1>
          <h2
            className="text-2xl md:text-3xl font-semibold text-[#4f7724] mb-6 animate-fadeInUp opacity-0"
            style={{ animationDelay: "0.3s", animationFillMode: "forwards" }}
          >
            Professional Commitment to Quality and Compliance 
          </h2>
          <p
            className="text-lg md:text-xl text-black mb-8 leading-relaxed max-w-2xl animate-fadeInUp opacity-0"
            style={{ animationDelay: "0.4s", animationFillMode: "forwards" }}
          >
            Committed to expanding its footprint in the WASH and 
environmental sector through innovation, digital solutions, and strategic partnerships.
          </p>
          {/* <div
            className="flex flex-wrap gap-4 animate-fadeInUp opacity-0"
            style={{ animationDelay: "0.5s", animationFillMode: "forwards" }}
          >
            <Button
              size="lg"
              className="bg-primary text-primary-foreground hover:bg-primary/90 text-lg px-8 transition-all duration-300 hover:scale-105 hover:shadow-xl"
            >
              Our Services
              <ArrowRightIcon className="ml-2 h-5 w-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="bg-transparent border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground text-lg px-8 transition-all duration-300 hover:scale-105"
            >
              Learn More
            </Button>
          </div> */}
        </div>
      </div>

      {/* Wave Decoration */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-16 md:h-24">
          <path
            d="M0 120L60 110C120 100 240 80 360 70C480 60 600 60 720 65C840 70 960 80 1080 85C1200 90 1320 90 1380 90L1440 90V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z"
            fill="var(--color-background)"
          />
        </svg>
      </div>
    </section>
  )
}
