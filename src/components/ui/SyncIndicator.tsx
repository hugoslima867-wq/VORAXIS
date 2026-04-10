'use client';

import { useSyncStore } from '@/stores/syncStore';
import { Wifi, WifiOff, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SyncIndicator() {
  const { status, lastSync } = useSyncStore();

  const configs = {
    offline: {
      icon: WifiOff,
      label: 'Offline',
      className: 'text-voraxis-muted border-voraxis-border',
    },
    sincronizando: {
      icon: Loader2,
      label: 'Sincronizando...',
      className: 'text-blue-400 border-blue-400/30',
      spin: true,
    },
    sincronizado: {
      icon: CheckCircle,
      label: 'Sincronizado',
      className: 'text-green-400 border-green-400/30',
    },
    erro: {
      icon: AlertCircle,
      label: 'Erro ao sincronizar',
      className: 'text-red-400 border-red-400/30',
    },
  };

  const config = configs[status];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border',
        config.className
      )}
    >
      <Icon
        className={cn('w-3 h-3', 'spin' in config && config.spin ? 'animate-spin' : '')}
      />
      <span>{config.label}</span>
    </div>
  );
}
