import type { ReactNode } from 'react';

interface PropertyGroupProps {
  title?: string;
  children: ReactNode;
}

const PropertyGroup = ({ title, children }: PropertyGroupProps) => {
  return (
    <div className="mb-4">
      {title && (
        <div className="text-xs font-semibold text-base-content/70 uppercase tracking-wide mb-3">
          {title}
        </div>
      )}
      <div className="space-y-2">
        {children}
      </div>
    </div>
  );
};

export default PropertyGroup;
