'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CollapsibleSectionProps {
  title: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
  badge?: React.ReactNode;
}

export function CollapsibleSection({
  title,
  icon,
  defaultOpen = true,
  children,
  badge,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="voraxis-section mb-3">
      <button
        type="button"
        className="voraxis-section-header w-full"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-2">
          {icon && <span className="text-voraxis-accent">{icon}</span>}
          <span className="text-sm font-semibold text-voraxis-text">{title}</span>
          {badge}
        </div>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-voraxis-muted transition-transform duration-200',
            open ? 'rotate-180' : ''
          )}
        />
      </button>

      {open && (
        <div className="p-4 border-t border-voraxis-border animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );
}
