import Link from "next/link";
import {
  Droplet,
  Trash2,
  FlaskConical,
  Building2,
  HardHat,
} from "lucide-react";

const services = [
  {
    id: "water-cleaning-disinfection",
    icon: Droplet,
    title:
      "Water Tank, Pipeline, and Water Well Cleaning and Disinfection Services",
  },
  {
    id: "water-quality-monitoring",
    icon: FlaskConical,
    title: " Water Quality Monitoring and Water Treatment Services",
  },
  {
    id: "consultancy-services",
    icon: Building2,
    title:
      "Consultancy Services in Water, Sanitation, and Environmental Management",
  },
  {
    id: "facility-management",
    icon: Trash2,
    title: " Management of Water and Sanitation Facilities and Infrastructure",
  },
];

export default function Services() {
  return (
    <section
      id="services"
      className="py-20 md:py-28 bg-white relative overflow-hidden"
    >
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <p className="text-cyan-600 font-semibold text-sm mb-2 uppercase tracking-wider">
            What We Offer
          </p>
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Our Services
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Comprehensive water and environmental solutions to safeguard public
            health and promote sustainability
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto mt-20">
          {services.map((service, index) => {
            const Icon = service.icon;
            return (
              <Link key={service.id} href={`/services/${service.id}`}>
                <div
                  className="group relative bg-white shadow-green-200 rounded-2xl p-8 transition-all duration-300 hover:shadow-xl border border-gray-200 animate-fadeInUp opacity-0 cursor-pointer"
                  style={{
                    animationDelay: `${index * 0.5}s`,
                    animationFillMode: "forwards",
                  }}
                >
                  {/* Decorative background circle */}
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gray-50 rounded-full -translate-y-1/2 translate-x-1/2 transition-all duration-500 group-hover:scale-110" />

                  {/* Icon */}
                  <div className="relative mb-6">
                    <Icon className="h-16 w-16 text-cyan-600 stroke-[1.5]" />
                  </div>

                  {/* Content */}
                  <h3 className="text-xl font-bold text-[#7CB342] mb-4 relative">
                    {service.title}
                  </h3>

                  {/* Arrow button */}
                  <div className="flex justify-end relative">
                    <div className="w-12 h-12 rounded-full border-2 border-gray-200 flex items-center justify-center group-hover:border-cyan-600 group-hover:bg-cyan-50 transition-all duration-300">
                      <svg
                        className="w-5 h-5 text-gray-600 group-hover:text-cyan-600 group-hover:translate-x-1 transition-all duration-300"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
