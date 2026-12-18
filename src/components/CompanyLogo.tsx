import { useState } from 'react';
import type { Company } from '../engine/types';

/** Company logo from /public/logos/{id}.png, falling back to the old
 *  brand-colour ticker badge if the image is missing or fails to load. */
export function CompanyLogo({
  company,
  size = 40,
  className = '',
}: {
  company: Company;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`flex-none flex items-center justify-center overflow-hidden bg-white ${className}`}
      style={{ width: size, height: size }}
    >
      {failed ? (
        <div
          className="w-full h-full flex items-center justify-center font-bold"
          style={{ backgroundColor: company.color, color: '#fff', fontSize: size * 0.32 }}
        >
          {company.ticker.slice(0, 2)}
        </div>
      ) : (
        <img
          src={`/logos/${company.id}.png`}
          alt={`${company.name} logo`}
          width={size}
          height={size}
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-[78%] h-[78%] object-contain"
          draggable={false}
        />
      )}
    </div>
  );
}
