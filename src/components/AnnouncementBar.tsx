import React from 'react';
import { useLocation } from 'react-router-dom';
import { Tag } from 'lucide-react';

interface AnnouncementBarProps {
  className?: string;
  variant?: 'header' | 'checkout' | 'embedded';
  hidePromos?: boolean;
}

export const AnnouncementBar: React.FC<AnnouncementBarProps> = ({
  className = '',
  variant = 'header',
  hidePromos = false,
}) => {
  const location = useLocation();
  const isSaleRoute = location.pathname.startsWith('/new-year-sale');

  const marqueeItems = isSaleRoute
    ? [
        { text: 'NEW YEAR & CHRISTMAS FESTIVE SALE LIVE', highlight: true },
        { text: 'EXCLUSIVE SEASONAL PRICING — NO COUPONS OR EXTRA PREPAID OFFERS APPLICABLE', highlight: true },
        { text: '100% PURE HIMALAYAN GOLD GRADE SHILAJIT', highlight: false },
        { text: 'LAB TESTED FOR HEAVY METALS', highlight: false },
        { text: 'NEW YEAR & CHRISTMAS FESTIVE SALE LIVE', highlight: true },
        { text: 'EXCLUSIVE SEASONAL PRICING — NO COUPONS OR EXTRA PREPAID OFFERS APPLICABLE', highlight: true },
        { text: 'FREE EXPRESS PAN-INDIA DELIVERY', highlight: false },
        { text: 'SAME DAY DELHIVERY EXPRESS DISPATCH', highlight: false },
      ]
    : [
        { text: 'EXTRA Rs.50 OFF ON PREPAID ORDERS', highlight: true },
        { text: 'EXTRA Rs.50 OFF ON FIRST ORDER', highlight: true, code: 'FIRST50' },
        { text: '100% PURE HIMALAYAN GOLD GRADE SHILAJIT', highlight: false },
        { text: 'LAB TESTED FOR HEAVY METALS', highlight: false },
        { text: 'EXTRA Rs.50 OFF ON PREPAID ORDERS', highlight: true },
        { text: 'EXTRA Rs.50 OFF ON FIRST ORDER', highlight: true, code: 'FIRST50' },
        { text: 'FREE EXPRESS PAN-INDIA DELIVERY', highlight: false },
        { text: 'SAME DAY DELHIVERY EXPRESS DISPATCH', highlight: false },
      ];

  if (variant === 'checkout') {
    if (hidePromos || isSaleRoute) {
      return null;
    }
    return (
      <div
        id="checkout-announcement-pill"
        className={`bg-[#F7F5EF] text-[#292D29] p-3.5 rounded-lg border border-[#E8E6DE] flex flex-col gap-1.5 ${className}`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#254735] uppercase">
          <Tag className="w-3.5 h-3.5 text-[#B89A63]" />
          <span>Active Instant Savings Available</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#292D29]">
          <span className="bg-[#FFFFFF] text-[#254735] px-2.5 py-1 rounded border border-[#E8E6DE] font-semibold">
            Extra Rs.50 Off on Prepaid Orders
          </span>
          <span className="text-[#747970]">•</span>
          <span className="bg-[#254735] text-[#F7F5EF] px-2.5 py-1 rounded font-semibold">
            Extra Rs.50 Off First Order (Code: FIRST50)
          </span>
        </div>
      </div>
    );
  }

  const renderMarqueeList = (prefix: string) => (
    <div className="flex items-center shrink-0 px-2">
      {marqueeItems.map((item, idx) => (
        <React.Fragment key={`${prefix}-${idx}`}>
          <div className="inline-flex items-center shrink-0 gap-1.5">
            <span
              className={`text-[10px] sm:text-[11px] tracking-[0.16em] uppercase whitespace-nowrap ${
                item.highlight ? 'font-bold text-[#FFFFFF]' : 'font-medium text-[#F7F5EF]/85'
              }`}
            >
              {item.text}
            </span>
            {item.code && (
              <span className="bg-[#B89A63] text-[#FFFFFF] text-[9px] font-bold px-1.5 py-0.5 rounded-xs tracking-widest">
                {item.code}
              </span>
            )}
          </div>

          <div className="inline-flex items-center justify-center px-5 sm:px-7 shrink-0">
            <span className="w-1 h-1 rounded-full bg-[#B89A63] shrink-0" />
          </div>
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <div
      id="global-moving-announcement-bar"
      className={`w-full overflow-hidden bg-[#254735] text-[#F7F5EF] border-b border-[#B89A63]/30 py-1.5 relative z-40 select-none ${className}`}
      title={isSaleRoute ? 'New Year & Christmas Festive Sale' : 'Special Prepaid & First Order Discount Offers'}
    >
      <div className="animate-marquee-left flex items-center whitespace-nowrap">
        {renderMarqueeList('set-1')}
        {renderMarqueeList('set-2')}
      </div>
    </div>
  );
};
