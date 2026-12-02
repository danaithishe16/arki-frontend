import { Card, CardContent } from "@/components/ui/card"
import { ClipboardCheck, Wrench, CheckCircle2 } from "lucide-react"

const steps = [
  {
    icon: ClipboardCheck,
    number: "01",
    title: "Assessment & Consultation",
    description:
      "Our team conducts a thorough assessment of your water systems and provides expert consultation on the best solutions.",
  },
  {
    icon: Wrench,
    number: "02",
    title: "Service Implementation",
    description:
      "We implement our professional services using certified methods and eco-friendly products following international standards.",
  },
  {
    icon: CheckCircle2,
    number: "03",
    title: "Quality Assurance",
    description:
      "Complete testing and quality verification to ensure optimal water quality, with ongoing maintenance support.",
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-gradient-to-br from-primary/5 via-background to-accent/5">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <p className="text-primary font-semibold text-lg mb-2">Simple Process</p>
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4">How It Works</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Our streamlined process ensures professional, efficient, and reliable water management services
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 max-w-5xl mx-auto">
          {steps.map((step, index) => {
            const Icon = step.icon
            return (
              <Card
                key={index}
                className="border-2 hover:border-primary transition-all duration-500 hover:shadow-2xl relative hover:-translate-y-2 group animate-fadeInUp opacity-0"
                style={{ animationDelay: `${index * 0.2}s`, animationFillMode: "forwards" }}
              >
                {/* Step Number Badge with pulse animation */}
                <div className="absolute -top-6 left-1/2 transform -translate-x-1/2">
                  <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground flex items-center justify-center font-bold text-lg shadow-lg group-hover:scale-110 transition-transform duration-300">
                    {step.number}
                  </div>
                </div>

                <CardContent className="p-6 md:p-8 text-center pt-12">
                  <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                    <Icon className="h-8 w-8 text-primary group-hover:text-accent transition-colors duration-300" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-3 group-hover:text-primary transition-colors">
                    {step.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">{step.description}</p>
                </CardContent>

                {/* Connector Line (except last item) */}
                {index < steps.length - 1 && (
                  <div className="hidden md:block absolute top-0 left-full w-8 h-0.5 bg-gradient-to-r from-primary to-accent transform translate-y-6" />
                )}
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
