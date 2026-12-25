import React from 'react';
import { Lock, Truck, Banknote } from 'lucide-react';

export const PaymentDeliveryTrustBar: React.FC = () => {
  return (
    <div
      id="payment-delivery-trust-bar"
      className="py-6 border-b border-[#FFFFFF]/15 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
    >
      {/* Official Payment & Delivery Partners */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#B89A63]">
          <Lock className="w-3.5 h-3.5" />
          <span>Trusted Payment &amp; Delivery Partners</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Razorpay Official Partner */}
          <a
            href="https://razorpay.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Secure payments powered by Razorpay"
            title="Secure Payments by Razorpay"
            className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-white border border-[#E8E6DE] hover:border-[#3395FF] transition-colors shadow-2xs"
          >
            <svg
              className="h-5 w-auto"
              viewBox="0 0 132 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="Razorpay"
            >
              <path d="M13.8 2L6.2 26H11.5L19.1 2H13.8Z" fill="#072654" />
              <path d="M11.6 11.4L3 20.6H9.6L14.2 11.4H11.6Z" fill="#3395FF" />
              <text
                x="23"
                y="20.5"
                fontFamily="system-ui, -apple-system, sans-serif"
                fontSize="18"
                fontWeight="800"
                fontStyle="italic"
                letterSpacing="-0.5"
                fill="#072654"
              >
                Razorpay
              </text>
            </svg>
            <span className="hidden sm:inline text-[9.5px] font-semibold uppercase tracking-wider text-[#254735] border-l border-[#E8E6DE] pl-2">
              Secured
            </span>
          </a>

          {/* Delhivery Official Partner */}
          <a
            href="https://www.delhivery.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Pan-India delivery powered by Delhivery"
            title="Express Delivery by Delhivery"
            className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-white border border-[#E8E6DE] hover:border-[#E31837] transition-colors shadow-2xs"
          >
            <svg
              className="h-4.5 w-auto"
              viewBox="0 0 130 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="Delhivery"
            >
              <text
                x="0"
                y="18.5"
                fontFamily="system-ui, -apple-system, sans-serif"
                fontSize="18.5"
                fontWeight="900"
                letterSpacing="0.8"
                fill="#111827"
              >
                DELHIVERY
              </text>
              <circle cx="123" cy="15.5" r="3" fill="#E31837" />
            </svg>
            <span className="hidden sm:inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-wider text-[#254735] border-l border-[#E8E6DE] pl-2">
              <Truck className="w-3 h-3 text-[#254735]" />
              Pan-India
            </span>
          </a>
        </div>
      </div>

      {/* Accepted Payment Sources */}
      <div className="flex flex-col gap-2.5 lg:items-end">
        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B89A63]">
          100% Secure Payment Methods
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {/* Visa */}
          <div
            className="h-8 px-3 rounded-md bg-white border border-[#E8E6DE] flex items-center justify-center shadow-2xs"
            title="Visa Accepted"
          >
            <svg
              className="h-3.5 w-auto"
              viewBox="0 0 48 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="Visa"
            >
              <text
                x="0"
                y="13.5"
                fontFamily="system-ui, -apple-system, sans-serif"
                fontSize="15"
                fontWeight="900"
                fontStyle="italic"
                letterSpacing="-0.4"
                fill="#1A1F71"
              >
                VISA
              </text>
            </svg>
          </div>

          {/* Mastercard */}
          <div
            className="h-8 px-2.5 rounded-md bg-white border border-[#E8E6DE] flex items-center gap-1.5 shadow-2xs"
            title="Mastercard Accepted"
          >
            <svg
              className="h-5 w-auto"
              viewBox="0 0 36 22"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="Mastercard"
            >
              <circle cx="13" cy="11" r="8.5" fill="#EB001B" />
              <circle cx="23" cy="11" r="8.5" fill="#F79E1B" fillOpacity="0.92" />
              <path
                d="M18 4.17A8.48 8.48 0 0 0 14.5 11 8.48 8.48 0 0 0 18 17.83 8.48 8.48 0 0 0 21.5 11 8.48 8.48 0 0 0 18 4.17Z"
                fill="#FF5F00"
              />
            </svg>
            <span className="text-[10px] font-bold tracking-tight text-[#292D29]">Mastercard</span>
          </div>

          {/* American Express */}
          <div
            className="h-8 px-2.5 rounded-md bg-[#006FCF] border border-[#005BB0] flex items-center justify-center shadow-2xs"
            title="American Express Accepted"
          >
            <span
              className="text-[10.5px] font-black tracking-wide text-white leading-none"
              aria-label="American Express"
            >
              AMEX
            </span>
          </div>

          {/* UPI */}
          <div
            className="h-8 px-2.5 rounded-md bg-white border border-[#E8E6DE] flex items-center gap-1 shadow-2xs"
            title="UPI Accepted (Google Pay, PhonePe, Paytm, BHIM)"
          >
            <svg
              className="h-4 w-auto"
              viewBox="0 0 46 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="UPI"
            >
              <text
                x="0"
                y="15.5"
                fontFamily="system-ui, -apple-system, sans-serif"
                fontSize="14"
                fontWeight="900"
                fontStyle="italic"
                fill="#4B5563"
              >
                UPI
              </text>
              <path d="M31 3L38 10L31 17V3Z" fill="#097939" />
              <path d="M36 3L43 10L36 17V3Z" fill="#F37021" />
            </svg>
          </div>

          {/* Cash on Delivery */}
          <div
            className="h-8 px-2.5 rounded-md bg-white border border-[#E8E6DE] flex items-center gap-1.5 shadow-2xs text-[#254735]"
            title="Cash on Delivery Available Across India"
          >
            <Banknote className="w-4 h-4 text-[#254735] shrink-0" />
            <span className="text-[10.5px] font-bold uppercase tracking-wide whitespace-nowrap">
              COD
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
