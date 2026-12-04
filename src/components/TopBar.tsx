import { LogIn, LogOut, Menu, PenLine, X } from 'lucide-react';
import { useState } from 'react';

export type NavSection = 'top' | 'ipl' | 'reports' | 'tactics' | 'admin';

interface TopBarProps {
  activeSection: NavSection;
  isSignedIn: boolean;
  isAdmin: boolean;
  onNavigate: (section: NavSection) => void;
  onPrimaryAction: () => void;
}

const PUBLIC_NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'top', label: 'Top Stories' },
  { id: 'ipl', label: 'IPL' },
  { id: 'reports', label: 'Match Reports' },
  { id: 'tactics', label: 'Tactics' },
];

export function TopBar({
  activeSection,
  isSignedIn,
  isAdmin,
  onNavigate,
  onPrimaryAction,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = isAdmin
    ? [...PUBLIC_NAV_ITEMS, { id: 'admin' as NavSection, label: 'Admin Panel' }]
    : PUBLIC_NAV_ITEMS;

  const handleNav = (id: NavSection) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#fbf9f5]/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#top-stories"
          onClick={(e) => {
            e.preventDefault();
            handleNav('top');
          }}
          className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#1c1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1e3a8a]"
        >
          The Pavilion
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1e3a8a] ${
                  isActive
                    ? 'border-[#9a3412] text-[#1c1917]'
                    : 'border-transparent hover:text-[#1c1917] hover:border-stone-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1e3a8a] hover:bg-[#172554] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a8a]"
          >
            {isAdmin ? (
              <>
                <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Post News</span>
              </>
            ) : isSignedIn ? (
              <>
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </>
            ) : (
              <>
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-stone-700 hover:text-stone-900 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#fbf9f5] px-4 py-3 flex flex-col gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`text-left py-2.5 px-2 text-sm font-medium whitespace-nowrap cursor-pointer ${
                activeSection === item.id ? 'text-[#9a3412]' : 'text-stone-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
