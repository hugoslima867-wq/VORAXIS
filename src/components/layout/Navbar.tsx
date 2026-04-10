'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { SyncIndicator } from '@/components/ui/SyncIndicator';
import { useAuth } from '@/hooks/useAuth';
import { LayoutDashboard, Archive, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface NavbarProps {
  user: { email?: string; user_metadata?: { full_name?: string; avatar_url?: string } };
}

export function Navbar({ user }: NavbarProps) {
  const { signOut } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { href: '/dashboard', label: 'Fichas', icon: LayoutDashboard },
    { href: '/backup', label: 'Backup', icon: Archive },
  ];

  const avatarUrl = user.user_metadata?.avatar_url;
  const displayName = user.user_metadata?.full_name || user.email || 'Usuário';

  return (
    <header className="sticky top-0 z-40 bg-voraxis-surface/90 backdrop-blur border-b border-voraxis-border">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
          <span className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-voraxis-accent to-voraxis-accent-light">
            VORAXIS
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden sm:flex items-center gap-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors',
                pathname.startsWith(href)
                  ? 'bg-voraxis-accent/10 text-voraxis-accent-light'
                  : 'text-voraxis-muted hover:text-voraxis-text hover:bg-voraxis-surface2'
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Right: sync + avatar */}
        <div className="flex items-center gap-3">
          <SyncIndicator />

          {/* Avatar */}
          <div className="hidden sm:flex items-center gap-2">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-7 h-7 rounded-full border border-voraxis-border"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-voraxis-accent/30 flex items-center justify-center text-xs text-voraxis-accent-light">
                {displayName[0]?.toUpperCase()}
              </div>
            )}
            <button
              onClick={signOut}
              className="text-voraxis-muted hover:text-voraxis-red transition-colors"
              title="Sair"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile menu button */}
          <button
            className="sm:hidden p-1.5 rounded-lg hover:bg-voraxis-surface2 text-voraxis-muted"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="sm:hidden border-t border-voraxis-border bg-voraxis-surface py-2 animate-fade-in">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                'flex items-center gap-2 px-4 py-3 text-sm transition-colors',
                pathname.startsWith(href)
                  ? 'text-voraxis-accent-light bg-voraxis-accent/5'
                  : 'text-voraxis-muted hover:text-voraxis-text'
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
          <div className="px-4 py-3 flex items-center justify-between border-t border-voraxis-border mt-1">
            <span className="text-xs text-voraxis-muted truncate">{displayName}</span>
            <button
              onClick={signOut}
              className="flex items-center gap-1.5 text-xs text-voraxis-red"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
