
import React from 'react';
import { CosmicCardBackdrop, CosmicSceneVariant } from './ui/CosmicCardBackdrop';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  colorClass?: string;
  cosmicVariant?: CosmicSceneVariant;
  cosmicPhase?: number;
}

const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  colorClass = "text-violet-700 dark:text-purple-500",
  cosmicVariant = 'lunar-arc',
  cosmicPhase = 0,
}) => {
  return (
    <div
      data-cosmic-scene="custom"
      className="glass-panel rounded-2xl p-3 sm:p-5 lg:p-6 flex flex-col items-center justify-center text-center gap-2 sm:gap-4 hover:bg-slate-50/90 dark:hover:bg-white/5 transition-colors cursor-default min-w-0 w-full overflow-hidden group"
    >
      <CosmicCardBackdrop variant={cosmicVariant} intensity="subtle" scrim="center" phase={cosmicPhase} />
      <div className={`p-2 sm:p-3 rounded-xl bg-slate-100/90 dark:bg-white/5 shrink-0 ${colorClass}`}>
        {icon}
      </div>
      <div className="min-w-0 w-full">
        <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-950 dark:text-white truncate">{value}</h3>
        <p className="text-slate-600 dark:text-gray-400 text-xs sm:text-xs lg:text-sm font-bold uppercase tracking-wider md:normal-case md:tracking-normal truncate">{label}</p>
      </div>
    </div>
  );
};

export default StatCard;
