import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  Instagram,
  CheckCircle2,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { BRAND_CONTACT, getStoredBrandContact } from '../data/content';
import { useStoreContent } from '../context/StoreContentContext';
import { getGeneralConciergeWhatsAppUrl } from '../utils/whatsapp';

export const ContactPage: React.FC = () => {
  const { content } = useStoreContent();
  const contact = content.contact || getStoredBrandContact();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Product & Dosage Guidance');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const activePhone = contact.phone || BRAND_CONTACT.phone;
  const activeEmail = contact.email || BRAND_CONTACT.email;
  const activeAddress = contact.address || contact.location || BRAND_CONTACT.address;
  const activeHours = contact.hours || BRAND_CONTACT.hours;
  const activeWhatsapp =
    contact.ctaWhatsappLink ||
    getGeneralConciergeWhatsAppUrl(contact.whatsappNumber || contact.phoneRaw);
  const instagramUrl = contact.instagramUrl || BRAND_CONTACT.instagramUrl;
  const instagramHandle = contact.instagram || BRAND_CONTACT.instagram;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div id="contact-page" className="min-h-screen pb-24 bg-[#F7F5EF] text-[#292D29]">
      {/* Hero Banner */}
      <section className="py-16 sm:py-20 bg-[#254735] text-[#F7F5EF] mb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center gap-3">
          <span className="text-xs font-bold tracking-[0.22em] uppercase text-[#B89A63]">
            CUSTOMER CARE &amp; CONCIERGE DESK
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-[#FFFFFF]">
            Contact Titan Shilajit
          </h1>
          <p className="text-sm sm:text-base text-[#F7F5EF]/85 max-w-2xl font-sans leading-relaxed">
            Questions about NABL lab reports, pack sizing, dosage guidance, or Delhivery tracking? Reach our Delhi headquarters directly via phone, WhatsApp, email, or the inquiry form below.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Information Cards */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-xl border border-[#E8E6DE] p-6 space-y-5 shadow-2xs">
              <h2 className="font-serif text-2xl font-normal text-[#292D29]">
                Direct Channels
              </h2>

              <div className="space-y-4 text-sm">
                <a
                  href={`tel:${(contact.phoneRaw || BRAND_CONTACT.phoneRaw).replace(/[^0-9+]/g, '')}`}
                  className="flex items-start gap-3.5 p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] hover:border-[#254735] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#254735] shrink-0 mt-1" />
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#747970]">
                      Customer Care Telephone
                    </span>
                    <span className="font-semibold text-[#292D29]">{activePhone}</span>
                  </div>
                </a>

                <a
                  href={`mailto:${activeEmail}`}
                  className="flex items-start gap-3.5 p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] hover:border-[#254735] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#254735] shrink-0 mt-1" />
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#747970]">
                      Concierge Email
                    </span>
                    <span className="font-semibold text-[#292D29] break-all">{activeEmail}</span>
                  </div>
                </a>

                <div className="flex items-start gap-3.5 p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                  <MapPin className="w-4 h-4 text-[#254735] shrink-0 mt-1" />
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#747970]">
                      Dispatch Headquarters
                    </span>
                    <span className="font-medium text-[#292D29]">{activeAddress}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                  <Clock className="w-4 h-4 text-[#254735] shrink-0 mt-1" />
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#747970]">
                      Support Hours
                    </span>
                    <span className="font-medium text-[#292D29]">{activeHours}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <a
                  href={activeWhatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-4 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#B89A63]" />
                  <span>WhatsApp Desk</span>
                </a>

                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-4 rounded-md bg-[#FFFFFF] hover:bg-[#F7F5EF] text-[#292D29] border border-[#E8E6DE] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                >
                  <Instagram className="w-4 h-4 text-[#254735]" />
                  <span>{instagramHandle}</span>
                </a>
              </div>
            </div>

            {/* Trust & Legal Links */}
            <div className="bg-white rounded-xl border border-[#E8E6DE] p-5 space-y-3 text-xs">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#254735]">
                <ShieldCheck className="w-4 h-4 text-[#B89A63]" />
                <span>Policies &amp; Consumer Protection</span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-[#747970]">
                <Link to="/about" className="hover:text-[#254735] underline">About Us</Link>
                <Link to="/terms-and-conditions" className="hover:text-[#254735] underline">Terms &amp; Conditions</Link>
                <Link to="/privacy-policy" className="hover:text-[#254735] underline">Privacy Policy</Link>
                <Link to="/shipping-policy" className="hover:text-[#254735] underline">Shipping Policy</Link>
                <Link to="/refund-policy" className="hover:text-[#254735] underline">Returns &amp; Refunds</Link>
              </div>
            </div>
          </div>

          {/* Customer Inquiry Form (Declarative WebMCP Annotated) */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E8E6DE] p-6 sm:p-8 shadow-2xs">
            <h2 className="font-serif text-2xl font-normal text-[#292D29] mb-1">
              Send an Inquiry
            </h2>
            <p className="text-xs text-[#747970] mb-6">
              Our wellness &amp; fulfillment specialists respond promptly within working hours.
            </p>

            {submitted ? (
              <div className="p-6 rounded-lg bg-[#F7F5EF] border border-[#254735]/30 text-center space-y-4">
                <CheckCircle2 className="w-10 h-10 text-[#254735] mx-auto" />
                <h3 className="font-serif text-xl text-[#292D29]">
                  Thank You, {name}!
                </h3>
                <p className="text-sm text-[#747970]">
                  Your inquiry regarding <strong>{topic}</strong> has been prepared. For fastest response, send it directly to our WhatsApp desk or email concierge.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={`https://wa.me/${(contact.whatsappNumber || BRAND_CONTACT.phoneRaw).replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                      `Hello Titan Shilajit Team,\nName: ${name}\nPhone: ${phone || 'N/A'}\nTopic: ${topic}\nMessage: ${message}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-md bg-[#254735] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4 text-[#B89A63]" />
                    <span>Send via WhatsApp Now</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage('');
                    }}
                    className="px-4 py-2.5 rounded-md border border-[#E8E6DE] text-xs font-semibold text-[#292D29] cursor-pointer"
                  >
                    New Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                toolname="submit_customer_inquiry"
                tooldescription="Submit a customer support, product dosage, or order tracking inquiry to Titan Shilajit."
                className="space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      toolparamdescription="Customer full name"
                      placeholder="Your name"
                      className="w-full px-3.5 py-2.5 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] text-sm focus:outline-none focus:border-[#254735]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1.5">
                      Mobile / WhatsApp Number
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      toolparamdescription="10-digit Indian phone number"
                      placeholder="+91 98XXX XXXXX"
                      className="w-full px-3.5 py-2.5 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] text-sm focus:outline-none focus:border-[#254735]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      toolparamdescription="Customer email address"
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] text-sm focus:outline-none focus:border-[#254735]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-topic" className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1.5">
                      Inquiry Topic
                    </label>
                    <select
                      id="contact-topic"
                      name="topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      toolparamdescription="Topic of inquiry"
                      className="w-full px-3.5 py-2.5 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] text-sm focus:outline-none focus:border-[#254735]"
                    >
                      <option value="Product & Dosage Guidance">Product &amp; Dosage Guidance</option>
                      <option value="Order Tracking & Delivery">Order Tracking &amp; Delivery</option>
                      <option value="NABL Lab Report Request">NABL Lab Report Request</option>
                      <option value="Cancellation or Return (6h / 24h)">Cancellation or Return (6h / 24h)</option>
                      <option value="Bulk / Wholesale Inquiry">Bulk / Wholesale Inquiry</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1.5">
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    toolparamdescription="Customer question or message details"
                    placeholder="Share your question, Order ID, or PIN code..."
                    className="w-full px-3.5 py-2.5 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] text-sm focus:outline-none focus:border-[#254735]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4 text-[#B89A63]" />
                  <span>Submit Inquiry</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
