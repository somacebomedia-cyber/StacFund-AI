// components/MobileBottomNav.tsx
import React from 'react';
import { LayoutDashboard, Search, Plus, ShieldCheck, Layers } from 'lucide-react';

export type BottomNavTab = 'dashboard' | 'funding' | 'needs' | 'more';

interface MobileBottomNavProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onOpenQuickAction: () => void;
  onOpenMore: () => void;
  isMoreOpen?: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentPage,
  onNavigate,
  onOpenQuickAction,
  onOpenMore,
  isMoreOpen = false,
}) => {
  const isDashboardActive = currentPage === 'dashboard' && !isMoreOpen;
  const isFundingActive = currentPage === 'funding' && !isMoreOpen;
  const isNeedsActive = currentPage === 'needs' && !isMoreOpen;
  const isMoreActive =
    isMoreOpen || ['applications', 'documents', 'tools', 'profile'].includes(currentPage);

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#070714]/95 backdrop-blur-xl border-t border-slate-200 dark:border-white/10 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] dark:shadow-[0_-8px_30px_rgba(0,0,0,0.6)] px-3 pb-safe"
    >
      <div className="relative flex items-center justify-between h-16 max-w-lg mx-auto">
        {/* Tab 1: Launchpad (Home) */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          aria-label="Go to Launchpad"
          aria-current={isDashboardActive ? 'page' : undefined}
          className={`flex-1 flex flex-col items-center justify-center py-1 min-h-[44px] min-w-[44px] transition-all group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400 rounded-xl ${
            isDashboardActive
              ? 'text-violet-700 dark:text-purple-400'
              : 'text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white'
          }`}
        >
          <div className="relative">
            <LayoutDashboard
              size={20}
              className={`transition-transform duration-200 ${isDashboardActive ? 'scale-110 stroke-[2.2]' : 'group-hover:scale-105'}`}
            />
            {isDashboardActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-violet-700 dark:bg-purple-400 rounded-full shadow-[0_0_6px_#7c3aed]" />
            )}
          </div>
          <span
            className={`text-xs mt-1 tracking-tight transition-colors ${
              isDashboardActive ? 'font-extrabold text-violet-800 dark:text-white' : 'font-medium'
            }`}
          >
            Launchpad
          </span>
        </button>

        {/* Tab 2: Funding Explorer */}
        <button
          type="button"
          onClick={() => onNavigate('funding')}
          aria-label="Explore Funding"
          aria-current={isFundingActive ? 'page' : undefined}
          className={`flex-1 flex flex-col items-center justify-center py-1 min-h-[44px] min-w-[44px] transition-all group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400 rounded-xl ${
            isFundingActive
              ? 'text-violet-700 dark:text-purple-400'
              : 'text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white'
          }`}
        >
          <div className="relative">
            <Search
              size={20}
              className={`transition-transform duration-200 ${isFundingActive ? 'scale-110 stroke-[2.2]' : 'group-hover:scale-105'}`}
            />
            {isFundingActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-violet-700 dark:bg-purple-400 rounded-full shadow-[0_0_6px_#7c3aed]" />
            )}
          </div>
          <span
            className={`text-xs mt-1 tracking-tight transition-colors ${
              isFundingActive ? 'font-extrabold text-violet-800 dark:text-white' : 'font-medium'
            }`}
          >
            Funding
          </span>
        </button>

        {/* Center: Elevated Quick Action Button (valid w-14 h-14 = 56px >= 44px) */}
        <div className="flex-1 flex flex-col items-center justify-center relative -top-3">
          <button
            type="button"
            data-dither="off"
            onClick={onOpenQuickAction}
            aria-label="Open AI Quick Actions"
            title="Create & AI Actions"
            className="w-14 h-14 rounded-full bg-gradient-to-tr from-violet-700 via-indigo-600 to-fuchsia-600 p-[2px] shadow-lg shadow-violet-600/35 dark:shadow-purple-900/50 hover:shadow-violet-700/50 transition-all duration-200 active:scale-95 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400"
          >
            <div className="w-full h-full rounded-full bg-violet-700/15 dark:bg-[#070714]/40 backdrop-blur-sm flex items-center justify-center group-hover:bg-transparent transition-colors">
              <Plus
                size={24}
                className="text-white drop-shadow-md transition-transform duration-300 group-hover:rotate-90 stroke-[2.5]"
              />
            </div>
          </button>
          <span className="text-xs font-extrabold text-violet-800 dark:text-purple-300 tracking-tight mt-0.5">
            Create
          </span>
        </div>

        {/* Tab 3: Funding Needs & Compliance */}
        <button
          type="button"
          onClick={() => onNavigate('needs')}
          aria-label="Funding Needs & Compliance"
          aria-current={isNeedsActive ? 'page' : undefined}
          className={`flex-1 flex flex-col items-center justify-center py-1 min-h-[44px] min-w-[44px] transition-all group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400 rounded-xl ${
            isNeedsActive
              ? 'text-violet-700 dark:text-purple-400'
              : 'text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white'
          }`}
        >
          <div className="relative">
            <ShieldCheck
              size={20}
              className={`transition-transform duration-200 ${isNeedsActive ? 'scale-110 stroke-[2.2]' : 'group-hover:scale-105'}`}
            />
            {isNeedsActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-violet-700 dark:bg-purple-400 rounded-full shadow-[0_0_6px_#7c3aed]" />
            )}
          </div>
          <span
            className={`text-xs mt-1 tracking-tight transition-colors ${
              isNeedsActive ? 'font-extrabold text-violet-800 dark:text-white' : 'font-medium'
            }`}
          >
            Needs
          </span>
        </button>

        {/* Tab 4: More / Tools Hub */}
        <button
          type="button"
          onClick={onOpenMore}
          aria-label="More Options & Tools"
          aria-current={isMoreActive ? 'page' : undefined}
          aria-expanded={isMoreOpen}
          className={`flex-1 flex flex-col items-center justify-center py-1 min-h-[44px] min-w-[44px] transition-all group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400 rounded-xl ${
            isMoreActive
              ? 'text-violet-700 dark:text-purple-400'
              : 'text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white'
          }`}
        >
          <div className="relative">
            <Layers
              size={20}
              className={`transition-transform duration-200 ${isMoreActive ? 'scale-110 stroke-[2.2]' : 'group-hover:scale-105'}`}
            />
            {isMoreActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-violet-700 dark:bg-purple-400 rounded-full shadow-[0_0_6px_#7c3aed]" />
            )}
          </div>
          <span
            className={`text-xs mt-1 tracking-tight transition-colors ${
              isMoreActive ? 'font-extrabold text-violet-800 dark:text-white' : 'font-medium'
            }`}
          >
            More
          </span>
        </button>
      </div>
    </nav>
  );
};

export default MobileBottomNav;
