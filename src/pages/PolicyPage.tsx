import React, { useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw, FileText, AlertCircle, ArrowLeft } from 'lucide-react';
import { BRAND_CONTACT, getStoredBrandContact } from '../data/content';
import { getGeneralConciergeWhatsAppUrl } from '../utils/whatsapp';
import { useStoreContent } from '../context/StoreContentContext';

export const PolicyPage: React.FC = () => {
  const location = useLocation();
  const { content: storeContent } = useStoreContent();
  const contact = storeContent?.contact || getStoredBrandContact();
  const activePhoneDisplay = contact.phoneDisplay || contact.phone || BRAND_CONTACT.phoneDisplay;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const getPolicyContent = () => {
    switch (location.pathname) {
      case '/shipping-policy':
        return {
          title: 'Shipping & Delivery Policy',
          icon: <Truck className="w-8 h-8 text-[#254735]" />,
          content: (
            <div className="space-y-4 text-sm text-[#747970] leading-relaxed">
              <h3 className="font-serif font-normal text-lg text-[#292D29]">1. Express Dispatch from Delhi</h3>
              <p>
                All Titan Shilajit orders placed directly or via our WhatsApp Concierge are processed and dispatched within 24 to 48 business hours from our central Delhi distribution center.
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">2. Delivery Timelines</h3>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Delhi NCR:</strong> 1 to 2 business days.</li>
                <li><strong>Metro Cities (Mumbai, Bengaluru, Hyderabad, Chennai, Kolkata):</strong> 2 to 4 business days.</li>
                <li><strong>Rest of India:</strong> 4 to 6 business days.</li>
              </ul>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">3. Complimentary Shipping</h3>
              <p>
                We provide complimentary express courier delivery across all serviceable pin codes in India for all Titan orders.
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">4. Order Tracking</h3>
              <p>
                Once dispatched, tracking links are sent via SMS and WhatsApp. You can query your consignment status anytime on WhatsApp with our team.
              </p>
            </div>
          ),
        };

      case '/refund-policy':
        return {
          title: 'Cancellation & Returns Policy',
          icon: <RotateCcw className="w-8 h-8 text-[#254735]" />,
          content: (
            <div className="space-y-5 text-sm text-[#747970] leading-relaxed">
              <div className="p-4 bg-[#A8B59A]/20 rounded-lg border border-[#A8B59A]/40 text-[#254735] font-semibold text-xs leading-relaxed">
                Titan Shilajit Customer Protection: Enjoy a <strong>6-Hour Instant Cancellation Window</strong> from order placement and a strict <strong>24-Hour Return Window</strong> upon package delivery.
              </div>

              <h3 className="font-serif font-normal text-lg text-[#292D29]">1. 6-Hour Instant Order Cancellation</h3>
              <p>
                Customers can cancel any placed order within <strong>6 hours of order placement</strong>. The exact time of placement is permanently recorded and printed on your official Tax Invoice and Order Slip.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#292D29]">
                <li><strong>How to Cancel:</strong> Click the "Cancel Order / Fill Return Form" button directly on your digital Order Slip or submit your Order ID through our online Return Form.</li>
                <li><strong>Refund Timeline:</strong> For prepaid orders (UPI / Card / Netbanking), 100% of the transaction amount is immediately reversed or sent to your provided UPI ID. For Cash on Delivery (COD) orders, cancellation prevents Delhivery dispatch.</li>
                <li><strong>Cutoff Expiry:</strong> After 6 hours, orders are automatically manifested and locked into our Delhi fulfillment conveyor with Delhivery Express.</li>
              </ul>

              <h3 className="font-serif font-normal text-lg text-[#292D29]">2. 24-Hour Post-Delivery Return Policy</h3>
              <p>
                From the exact minute your package is marked <strong>Delivered</strong> by Delhivery Express tracking, a strict <strong>24-hour inspection &amp; return window</strong> is active.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#292D29]">
                <li><strong>Eligible Conditions:</strong> Transit container breakage, broken pharmaceutical jar seal, resin leakage, or incorrect variant delivered.</li>
                <li><strong>Reporting Window:</strong> You must submit the Return Form or notify our WhatsApp Concierge at {activePhoneDisplay} within <strong>24 hours of delivery</strong> along with photo evidence of the packaging.</li>
                <li><strong>Doorstep Reverse-Pickup:</strong> Upon review, our Delhi dispatch team will arrange a complimentary Delhivery doorstep reverse-pickup within 24 to 48 hours.</li>
              </ul>

              <h3 className="font-serif font-normal text-lg text-[#292D29]">3. Botanical Hygiene &amp; Bio-Safety Policy</h3>
              <p>
                Because authentic Himalayan Shilajit is an ingested dietary botanical supplement, opened or partially consumed jars after 24 hours of delivery cannot be accepted for return due to national AYUSH and FSSAI health and safety hygiene regulations.
              </p>

              <h3 className="font-serif font-normal text-lg text-[#292D29]">4. Concierge Assistance</h3>
              <p>
                For immediate assistance regarding order cancellations or returns, contact our Delhi dispatch desk directly on WhatsApp at <strong>{activePhoneDisplay}</strong> (available 7 days a week).
              </p>
            </div>
          ),
        };

      case '/privacy-policy':
        return {
          title: 'Privacy Policy',
          icon: <ShieldCheck className="w-8 h-8 text-[#254735]" />,
          content: (
            <div className="space-y-4 text-sm text-[#747970] leading-relaxed">
              <h3 className="font-serif font-normal text-lg text-[#292D29]">1. Information Collection</h3>
              <p>
                Titan Shilajit collects minimal personal contact details (such as Name, Phone Number, Delivery Address, and Wellness Assessment preferences) strictly to fulfill product orders and deliver tailored educational recommendations.
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">2. Non-Disclosure &amp; Security</h3>
              <p>
                We do not sell, rent, or trade your personal data to third-party marketing brokers. All WhatsApp communications are encrypted and managed directly by our dedicated Delhi support team.
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">3. Communications</h3>
              <p>
                You may opt out of promotional messages or newsletter updates at any time by messaging STOP to our official WhatsApp line.
              </p>
            </div>
          ),
        };

      case '/terms-and-conditions':
        return {
          title: 'Terms & Conditions',
          icon: <FileText className="w-8 h-8 text-[#254735]" />,
          content: (
            <div className="space-y-4 text-sm text-[#747970] leading-relaxed">
              <p>
                Welcome to <strong>Titan Shilajit (SRT Wellbeing)</strong>, operated by <strong>Shri Ram Traders</strong> ({(contact.address || BRAND_CONTACT.address).replace(/Shiv Ram Traders/gi, 'Shri Ram Traders')}). By accessing <strong>srtwellbeing.com</strong> or placing an order, you agree to the terms outlined below.
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">1. Product Authenticity, Pricing &amp; Festive Sale Rules</h3>
              <p>
                All prices are listed in Indian Rupees (INR) inclusive of applicable taxes unless stated otherwise. Prepaid discount offers and first-order coupon codes (such as <strong>FIRST50</strong>) apply only to eligible standard-catalog orders as displayed at checkout. <strong>No coupon codes (including FIRST50) and no extra prepaid discounts are applicable on New Year &amp; Christmas Sale items.</strong>
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">2. Order Fulfillment, 6-Hour Cancellation &amp; 24-Hour Returns</h3>
              <p>
                Orders ship across India via Delhivery Express within 24–48 business hours. Customers may cancel within <strong>6 hours</strong> of order placement or report transit damage/broken seals within <strong>24 hours of delivery</strong> under our <Link to="/refund-policy" className="text-[#254735] font-semibold underline">Returns &amp; Cancellations Policy</Link>.
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">3. Responsible Supplement Use</h3>
              <p>
                Titan Shilajit products are natural dietary wellness supplements intended for adult use as directed and are not intended to diagnose, treat, cure, or prevent any disease.
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">4. Governing Law &amp; Support</h3>
              <p>
                These Terms &amp; Conditions are governed by the laws of India with jurisdiction in New Delhi. For support, email <strong>{contact.email || BRAND_CONTACT.email}</strong> or call <strong>{activePhoneDisplay}</strong>.
              </p>
            </div>
          ),
        };

      case '/disclaimer':
      default:
        return {
          title: 'Health & Medical Disclaimer',
          icon: <AlertCircle className="w-8 h-8 text-[#254735]" />,
          content: (
            <div className="space-y-4 text-sm text-[#747970] leading-relaxed">
              <div className="p-4 bg-[#A8B59A]/20 rounded-lg border border-[#A8B59A]/40 text-[#254735] font-semibold text-xs">
                Important Notice: Titan Shilajit is a natural dietary botanical supplement, not a pharmaceutical prescription drug.
              </div>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">1. Educational Purpose</h3>
              <p>
                The information provided on this website, in our Himalayan Wellness Assessment, and through our WhatsApp communications is intended solely for educational, dietary, and historical reference. It is not a substitute for professional medical diagnosis, advice, or treatment.
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">2. No Therapeutic Claims</h3>
              <p>
                Titan Shilajit products are not intended to diagnose, mitigate, treat, cure, or prevent any disease or chronic pathological condition.
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">3. Physician Consultation</h3>
              <p>
                Always seek the advice of your qualified physician or healthcare provider prior to starting any new herbal supplement, particularly if you are pregnant, nursing, have active kidney or cardiovascular conditions, or take prescription pharmaceuticals.
              </p>
              <h3 className="font-serif font-normal text-lg text-[#292D29]">4. Individual Variance</h3>
              <p>
                Because individual metabolic and lifestyle factors differ, individual experiences and results may vary.
              </p>
            </div>
          ),
        };
    }
  };

  const { title, icon, content } = getPolicyContent();

  return (
    <div id="policy-page" className="min-h-screen pt-8 sm:pt-12 pb-24 bg-[#F7F5EF] text-[#292D29]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#254735] hover:underline mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>

        <div className="bg-white rounded-xl border border-[#E8E6DE] p-6 sm:p-12 shadow-2xs">
          <div className="flex items-center gap-4 mb-8 pb-6 border-b border-[#E8E6DE]">
            <div className="p-3 bg-[#F7F5EF] rounded-lg border border-[#E8E6DE]">
              {icon}
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#254735]">
                TITAN LEGAL &amp; CONSUMER POLICIES
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-normal text-[#292D29]">
                {title}
              </h1>
            </div>
          </div>

          {content}

          <div className="mt-12 pt-6 border-t border-[#E8E6DE] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#747970]">
            <span>
              {location.pathname === '/refund-policy'
                ? 'Need to request a return or damage replacement?'
                : 'Have questions about our terms or policies?'}
            </span>
            {location.pathname === '/refund-policy' ? (
              <a
                href={contact.ctaWhatsappLink || getGeneralConciergeWhatsAppUrl(contact.whatsappNumber || contact.phoneRaw)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#254735] font-bold hover:underline flex items-center gap-1.5"
              >
                <span>Initiate Return with Delhi Concierge on WhatsApp ({activePhoneDisplay})</span>
              </a>
            ) : (
              <Link
                to="/faq"
                className="text-[#254735] font-bold hover:underline"
              >
                Visit Help &amp; FAQ Desk
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
