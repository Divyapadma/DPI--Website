import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import PageHero from "@/components/ui/PageHero";
import ScrollReveal from "@/components/ui/ScrollReveal";
import LeadForm from "@/components/forms/LeadForm";
import { CONTACT } from "@/components/layout/site-info";
import { pageUrlMetadata } from "@/lib/seo";

const TITLE = "Contact Us | Techzone 4, Greater Noida West";
const DESCRIPTION =
  "Talk to a DPI property advisor or book a site visit. Office in Techzone 4, Greater Noida West. Call or WhatsApp us.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...pageUrlMetadata("/contact", { title: `${TITLE} | DPI`, description: DESCRIPTION }),
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Get In Touch"
        title="We'd Love to Hear From You"
        description="Reach out for site visits, price sheets, or general enquiries — our team responds within one business day."
      />

      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:gap-14 sm:px-6 sm:py-16 lg:grid-cols-5 lg:px-10 lg:py-20">
        <ScrollReveal className="lg:col-span-2">
          <h2 className="font-display text-xl text-charcoal sm:text-2xl">Contact Details</h2>
          <ul className="mt-6 space-y-5 sm:space-y-6">
            <li className="flex gap-4">
              <MapPin className="mt-1 shrink-0 text-terracotta" size={20} />
              <div className="min-w-0">
                <p className="text-sm text-charcoal">Head Office</p>
                <p className="text-sm text-taupe">{CONTACT.address}</p>
              </div>
            </li>
            <li className="flex gap-4">
              <Phone className="mt-1 shrink-0 text-terracotta" size={20} />
              <div>
                <p className="text-sm text-charcoal">Call Us</p>
                <a href={CONTACT.phoneHref} className="inline-block py-1 text-sm text-taupe hover:text-terracotta">
                  {CONTACT.phone}
                </a>
              </div>
            </li>
            <li className="flex gap-4">
              <Mail className="mt-1 shrink-0 text-terracotta" size={20} />
              <div>
                <p className="text-sm text-charcoal">Email Us</p>
                <a href={CONTACT.emailHref} className="inline-block py-1 text-sm text-taupe hover:text-terracotta break-all">
                  {CONTACT.email}
                </a>
              </div>
            </li>
            <li className="flex gap-4">
              <MessageCircle className="mt-1 shrink-0 text-terracotta" size={20} />
              <div>
                <p className="text-sm text-charcoal">WhatsApp</p>
                <a
                  href={CONTACT.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block py-1 text-sm text-taupe hover:text-terracotta"
                >
                  Chat with us
                </a>
              </div>
            </li>
          </ul>

          <h2 className="font-display mt-8 text-xl text-charcoal sm:mt-10 sm:text-2xl">Our Office</h2>
          <div className="mt-4 space-y-2 text-sm text-taupe">
            <p className="text-charcoal">Divya Padma Infosystem LLP</p>
            <p>
              4th Floor, Artha Mart, F-417, Tech Zone IV, Amrapali Dream Valley, Greater Noida, Uttar Pradesh 201318
            </p>
            <p>Office hours: Monday, Wednesday to Sunday, 10:30 AM to 6:30 PM</p>
            <p>Tuesday: Closed</p>
          </div>

          <div className="glass-card mt-8 overflow-hidden rounded-2xl sm:mt-10">
            <iframe
              title="DPI office location"
              src={`https://www.google.com/maps?q=${CONTACT.latitude},${CONTACT.longitude}&z=16&output=embed`}
              className="h-52 w-full border-0 sm:h-64"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${CONTACT.latitude},${CONTACT.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-terracotta hover:underline"
          >
            <MapPin size={14} />
            Get Directions
          </a>
        </ScrollReveal>

        <ScrollReveal delay={0.15} className="lg:col-span-3">
          <div className="glass-card rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-xl text-charcoal sm:text-2xl">Send Us a Message</h2>
            <p className="mt-2 text-sm text-taupe">Fill in your details and we&apos;ll get back to you shortly.</p>
            <LeadForm formType="contact" className="mt-6 sm:mt-8" submitLabel="Send Message" />
          </div>
        </ScrollReveal>
      </section>
    </>
  );
}
