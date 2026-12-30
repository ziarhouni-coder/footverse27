import React from 'react';
import footverseLogoImg from '../assets/images/footverse_pro_logo_1798663103434.jpg';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'w-44' }) => {
  return (
    <span
      className={`inline-flex items-center justify-center aspect-[16/4.4] overflow-hidden shrink-0 select-none ${className}`}
    >
      <img
        src={footverseLogoImg}
        alt="FootVerse 27"
        referrerPolicy="no-referrer"
        className="w-[114%] max-w-none h-auto translate-y-[0.5%] mix-blend-lighten pointer-events-none"
      />
    </span>
  );
};
