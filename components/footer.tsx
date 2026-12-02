import {
  RecycleIcon as RecyclingIcon,
  FacebookIcon,
  TwitterIcon,
  InstagramIcon,
  LinkedinIcon,
} from "lucide-react";
import Image from "next/image";

export default function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground gap-3">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-primary text-accent-foreground p-2 rounded-lg">
                <Image
                  src="/logo.jpg"
                  alt="ARKI Environmental Services Logo"
                  width={60}
                  height={60}
                  className="h-14 w-14 object-contain"
                />
              </div>
              <div>
                <h3 className="text-2xl font-bold">ARKI</h3>
                <p className="text-xs text-primary-foreground/80">
                  Environmental Services PLC
                </p>
              </div>
            </div>
            <p className="text-primary-foreground/80 leading-relaxed mb-4">
              Professional water management solutions for safe, hygienic water
              quality. Protecting public health across Ethiopia.
            </p>
            <div className="flex gap-3">
              <a
                href="#"
                className="bg-primary-foreground/10 hover:bg-accent p-2 rounded-lg transition-colors"
              >
                <FacebookIcon className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="bg-primary-foreground/10 hover:bg-accent p-2 rounded-lg transition-colors"
              >
                <LinkedinIcon className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-bold mb-4">Quick Links</h4>
            <ul className="space-y-3">
              <li>
                <a
                  href="#home"
                  className="text-primary-foreground/80 hover:text-accent transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#services"
                  className="text-primary-foreground/80 hover:text-accent transition-colors"
                >
                  Services
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  className="text-primary-foreground/80 hover:text-accent transition-colors"
                >
                  About Us
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  className="text-primary-foreground/80 hover:text-accent transition-colors"
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>

          {/* Services */}
          <div className="pl-50" >
            <h4 className="text-lg font-bold mb-4">Our Services</h4>
            <ul className="space-y-3">
              <li className="text-primary-foreground/80">
                Water Storage Systems
              </li>
              <li className="text-primary-foreground/80">
                Water Well Services
              </li>
              <li className="text-primary-foreground/80">
                Disinfection Services
              </li>
              <li className="text-primary-foreground/80">Quality Testing</li>
            </ul>
          </div>

          {/* Newsletter */}
          {/* 
          <div>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Your email"
                className="flex-1 px-4 py-2 rounded-lg bg-primary-foreground/10 border border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <button className="bg-accent text-accent-foreground px-6 py-2 rounded-lg font-semibold hover:bg-accent/90 transition-colors">
                Subscribe
              </button>
            </div>
          </div>
          */}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-primary-foreground/20">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-center items-center gap-4 text-sm text-primary-foreground/80">
            <p>© 2025 ARKI Environmental Services. All rights reserved.</p>
            {/* <div className="flex gap-6">
              <a href="#" className="hover:text-accent transition-colors">
                Privacy Policy
              </a>
              <a href="#" className="hover:text-accent transition-colors">
                Terms of Service
              </a>
              <a href="#" className="hover:text-accent transition-colors">
                Cookie Policy
              </a>
            </div> */}
          </div>
        </div>
      </div>
    </footer>
  );
}
