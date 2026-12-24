import { Home, Calculator, Table, User } from 'lucide-react';
import type { ViewType } from '../App';
import { useAuthStore } from '../store/useAuthStore';

interface MobileBottomNavProps {
  currentView: ViewType;
  navigateTo: (v: ViewType) => void;
}

export const MobileBottomNav = ({
  currentView,
  navigateTo
}: MobileBottomNavProps) => {
  const { user, profile } = useAuthStore();

  const navItems = [
    { id: 'home', label: 'Home', view: 'home' as const, icon: Home },
    { id: 'calculator', label: 'Calc', view: 'calculator' as const, icon: Calculator },
    { id: 'results', label: 'Results', view: 'results' as const, icon: Table },
    ...(user && profile ? [{ id: 'profile', label: 'Profile', view: 'profile' as const, icon: User }] : []),
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-black/15 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-stretch justify-around px-3 py-1.5 h-16 max-w-md mx-auto gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.view;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.view)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 flex-1 min-w-0 px-2 rounded-xl transition-colors touch-manipulation ${
                isActive
                  ? 'bg-[#801618] text-white'
                  : 'text-gray-600 hover:text-black'
              }`}
            >
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} className="shrink-0" />
              <span className={`text-xs leading-none ${isActive ? 'font-bold text-white' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
