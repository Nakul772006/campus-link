import { CheckCircle2, Clock, Link2, MousePointerClick } from 'lucide-react';
import type { StatsData } from '../services/api';

interface StatsCardsProps {
  stats: StatsData;
  loading: boolean;
}

export function StatsCards({ stats, loading }: StatsCardsProps) {
  const cards = [
    {
      label: 'Total Links',
      value: stats.totalLinks,
      icon: Link2,
      iconWrap: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Total Clicks',
      value: stats.totalClicks,
      icon: MousePointerClick,
      iconWrap: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Active Links',
      value: stats.activeLinks,
      icon: CheckCircle2,
      iconWrap: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Expired Links',
      value: stats.expiredLinks,
      icon: Clock,
      iconWrap: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <section aria-label="Link statistics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-600 sm:text-sm">
                {card.label}
              </span>
              <span className={`rounded-xl p-2 ${card.iconWrap}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {loading ? '—' : card.value.toLocaleString()}
            </p>
          </div>
        );
      })}
    </section>
  );
}
