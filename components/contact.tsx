"use client";

import type React from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PhoneIcon, MailIcon, MapPinIcon } from "lucide-react";

export default function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Form submitted:", formData);
    // Handle form submission
  };

  return (
    <section id="contact" className="relative min-h-screen flex items-center">
      <div className="w-full h-full grid lg:grid-cols-2">
        {/* Left Side - Map Background with Contact Info */}
        <div className="relative min-h-[600px] lg:min-h-screen">
          {/* Google Maps Embed */}
          <div className="absolute inset-0 z-0">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d252230.02028974562!2d38.6130058!3d8.9806034!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x164b85cef5ab402d%3A0x8467b6b037a24d49!2sAddis%20Ababa%2C%20Ethiopia!5e0!3m2!1sen!2sus!4v1234567890"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="grayscale-[50%] opacity-70"
            />
          </div>

          {/* Overlay Content */}
          <div className="relative z-10 h-full flex items-center justify-center p-8 lg:p-16 bg-gradient-to-br from-black/60 to-black/40">
            <div className="max-w-lg animate-fadeInUp">
              <p className="text-[#7CB342] font-['Dancing_Script',cursive] text-2xl mb-3">
                Get in Touch with us
              </p>
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
                Contact with the Team
              </h2>
              <p className="text-gray-200 text-lg mb-12 leading-relaxed">
                Reach out to ARKI Environmental Services for professional water
                and environmental management solutions tailored to your needs.
              </p>

              {/* Contact Info with Yellow Circular Icons */}
              <div className="space-y-8">
                <div className="flex items-center gap-4 group">
                  <div className="w-16 h-16 rounded-full bg-[#7CB342] flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110">
                    <PhoneIcon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <p className="text-gray-300 text-sm mb-1">
                      Have any questions?
                    </p>
                    <p className="text-white font-semibold text-lg">
                      Free: +251 911330007
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 group">
                  <div className="w-16 h-16 rounded-full bg-[#7CB342] flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110">
                    <MailIcon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <p className="text-gray-300 text-sm mb-1">Write a email</p>
                    <p className="text-white font-semibold text-lg">
                      yosephkebede@arkienviromentalservice.com
                      danieltesfaye@arkienviromentalservice.com{" "}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 group">
                  <div className="w-16 h-16 rounded-full bg-[#7CB342] flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110">
                    <MapPinIcon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <p className="text-gray-300 text-sm mb-1">
                      Visit our location
                    </p>
                    <p className="text-white font-semibold text-lg">
                      Addis Ababa, Lemi Kura Sub City Wereda 10, Abuki Building
                      4th Floor
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Contact Form */}
        <div className="bg-white flex items-center justify-center p-8 lg:p-16">
          <div
            className="w-full max-w-xl animate-fadeInUp"
            style={{ animationDelay: "0.2s" }}
          >
            <p className="text-[#7CB342] font-['Dancing_Script',cursive] text-2xl mb-3">
              Write Message
            </p>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-10">
              Send a Message
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Input
                  type="text"
                  placeholder="Full Name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                  className="h-14 bg-gray-100 border-0 rounded-none text-gray-800 placeholder:text-gray-500"
                />
              </div>

              <div>
                <Input
                  type="email"
                  placeholder="Email Address"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  required
                  className="h-14 bg-gray-100 border-0 rounded-none text-gray-800 placeholder:text-gray-500"
                />
              </div>

              <div>
                <Input
                  type="tel"
                  placeholder="Phone"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  required
                  className="h-14 bg-gray-100 border-0 rounded-none text-gray-800 placeholder:text-gray-500"
                />
              </div>

              <div>
                <Input
                  type="text"
                  placeholder="Subject"
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData({ ...formData, subject: e.target.value })
                  }
                  required
                  className="h-14 bg-gray-100 border-0 rounded-none text-gray-800 placeholder:text-gray-500"
                />
              </div>

              <div>
                <Textarea
                  placeholder="Write a Message"
                  value={formData.message}
                  onChange={(e) =>
                    setFormData({ ...formData, message: e.target.value })
                  }
                  required
                  rows={6}
                  className="bg-gray-100 border-0 rounded-none resize-none text-gray-800 placeholder:text-gray-500"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-14 bg-[#7CB342] hover:bg-[#7CB342]/90 text-gray-900 font-semibold text-lg rounded-none uppercase tracking-wide transition-all hover:shadow-lg"
              >
                Send a Message
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
