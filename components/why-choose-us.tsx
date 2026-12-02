import { CheckCircle, Star, Shield, Award, Users, Leaf } from "lucide-react"

const reasons = [
  {
    icon: CheckCircle,
    title: "Specialized Expertise",
    description:
      "Combining engineering know-how with environmental health standards, we ensure safe and compliant water management solutions.",
  },
  {
    icon: Star,
    title: "Certified SOPs",
    description:
      "Following national and international standards including ES 590/2013 and WHO guidelines for water quality and sanitation.",
  },
  {
    icon: Shield,
    title: "Safety First",
    description:
      "Adherence to Occupational Health & Safety protocols to protect both workers and clients during all operations.",
  },
  {
    icon: Award,
    title: "Quality Assurance",
    description:
      "Rigorous quality control at every stage, from initial assessment to final testing and certification of services.",
  },
  {
    icon: Users,
    title: "Experienced Team",
    description:
      "Professional team with years of experience in water management, sanitation, and environmental infrastructure.",
  },
  {
    icon: Leaf,
    title: "Eco-Friendly Practices",
    description:
      "Sustainable and environmentally responsible methods that promote long-term water conservation and public health.",
  },
]

export default function WhyChooseUs() {
  return (
    <section className="py-20 bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16 animate-fadeInUp">
          <p className="text-primary text-2xl md:text-3xl mb-3" style={{ fontFamily: "var(--font-script)" }}>
            Why Choose ARKI?
          </p>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">Our Key Advantages</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            Discover why leading organizations and communities across Ethiopia trust ARKI Environmental Services for
            their water and environmental management needs.
          </p>
        </div>

        {/* Cards Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {reasons.map((reason, index) => {
            const Icon = reason.icon
            return (
              <div
                key={index}
                className="group bg-card border border-border rounded-lg overflow-hidden hover:shadow-2xl transition-all duration-500 animate-fadeInUp opacity-0"
                style={{
                  animationDelay: `${index * 0.1}s`,
                  animationFillMode: "forwards",
                }}
              >
                {/* Image Area with Icon */}
                <div className="relative h-48 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent overflow-hidden">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative">
                      <div className="absolute inset-0 bg-primary/20 rounded-full blur-2xl scale-150 group-hover:scale-[2] transition-transform duration-700"></div>
                      <div className="relative bg-gradient-to-br from-primary to-secondary p-6 rounded-2xl group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                        <Icon className="h-12 w-12 text-primary-foreground" />
                      </div>
                    </div>
                  </div>
                  {/* Yellow Badge
                  <div className="absolute bottom-4 right-4 bg-accent text-foreground px-4 py-2 rounded-md font-bold text-sm shadow-lg">
                    {reason.highlight}
                  </div> */}
                </div>

                {/* Content Area */}
                <div className="p-6">
                  <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">{reason.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{reason.description}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
