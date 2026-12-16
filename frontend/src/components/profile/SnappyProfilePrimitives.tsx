import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Crown,
  Info,
  Pencil,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

export interface SnappyBadgeItem {
  id: string;
  icon: React.ReactNode;
  label: string;
}

export interface SnappyKpiBarItem {
  id: string;
  label: string;
  value: string | number;
  sublabel?: string;
  trendText: string;
  trendDirection?: 'up' | 'down' | 'neutral';
  tone: 'blue' | 'purple' | 'emerald';
  heightClass: string;
  onClick?: () => void;
  showArrow?: boolean;
}

export interface DualSegmentRow {
  id: string;
  label: string;
  primaryPercent: number;
  secondaryPercent: number;
  primaryText?: string;
  secondaryText?: string;
  rightText: string;
}

export interface EmeraldProgressRow {
  id: string;
  label: string;
  percent: number;
  rightText: string;
}

export interface HighlightSlideItem {
  id: string;
  eyebrow: string;
  label: string;
  value: string;
  subtext?: string;
}

export interface SnappyFilterTab {
  id: string;
  label: string;
  count?: number;
}

/* ==================== 1. Top Subtle Lavender Banner ==================== */
export const SnappyPromoBanner: React.FC<{
  badgeLabel: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ badgeLabel, message, actionLabel, onAction }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F3ECFF] px-3.5 py-2.5 text-xs">
    <div className="flex flex-wrap items-center gap-2.5">
      <span className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-white shadow-sm">
        <Crown className="h-3 w-3" />
        {badgeLabel}
      </span>
      <span className="font-medium text-[#5B21B6]">{message}</span>
    </div>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="inline-flex items-center gap-1 font-semibold text-[#6D28D9] transition hover:text-[#4C1D95] hover:underline"
      >
        <span>{actionLabel}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    )}
  </div>
);

/* ==================== 2. Profile Hero + 3 Stepped KPI Bars ==================== */
export const SnappyProfileHeader: React.FC<{
  name: string;
  avatarUrl?: string | null;
  initials: string;
  avatarGradientClass?: string;
  verifiedColorClass?: string;
  onEditOrQuickAction?: () => void;
  quickActionTitle?: string;
  quickActionIcon?: React.ReactNode;
  inlineStats: { label: string; value?: string | number }[];
  badges: SnappyBadgeItem[];
  kpiBars: [SnappyKpiBarItem, SnappyKpiBarItem, SnappyKpiBarItem];
}> = ({
  name,
  avatarUrl,
  initials,
  avatarGradientClass = 'from-[#FDE68A] via-[#FBCFE8] to-[#DDD6FE]',
  verifiedColorClass = 'bg-[#3B82F6]',
  onEditOrQuickAction,
  quickActionTitle = 'Tác vụ nhanh',
  quickActionIcon,
  inlineStats,
  badges,
  kpiBars,
}) => {
  const toneStyles: Record<
    SnappyKpiBarItem['tone'],
    {
      bg: string;
      border: string;
      pill: string;
      trendIcon: string;
    }
  > = {
    blue: {
      bg: 'bg-[#EFF5FF]',
      border: 'border-b-[3px] border-[#3B82F6]',
      pill: 'bg-[#DBEAFE] text-[#1D4ED8]',
      trendIcon: 'text-[#2563EB]',
    },
    purple: {
      bg: 'bg-[#F5EEFF]',
      border: 'border-b-[3px] border-[#A855F7]',
      pill: 'bg-[#E9D5FF] text-[#7E22CE]',
      trendIcon: 'text-[#9333EA]',
    },
    emerald: {
      bg: 'bg-[#ECFDF5]',
      border: 'border-b-[3px] border-[#10B981]',
      pill: 'bg-[#D1FAE5] text-[#047857]',
      trendIcon: 'text-[#059669]',
    },
  };

  return (
    <section className="flex flex-col gap-7 border-b border-[#ECEBF0] pb-7 pt-2 lg:flex-row lg:items-end lg:justify-between">
      {/* Left: Avatar + Name + Inline Stats + 2-row Pill Badges */}
      <div className="min-w-0 flex-1">
        <div className="relative inline-block">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name}
              className="h-20 w-20 rounded-full object-cover ring-4 ring-[#F7F7F9] sm:h-24 sm:w-24"
            />
          ) : (
            <div
              className={`flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br ${avatarGradientClass} font-display text-2xl font-bold text-[#14121a] ring-4 ring-[#F7F7F9] sm:h-24 sm:w-24 sm:text-3xl`}
            >
              {initials}
            </div>
          )}
          <span
            title="Tài khoản đã xác thực"
            className={`absolute right-0.5 top-0.5 flex h-6 w-6 items-center justify-center rounded-full ${verifiedColorClass} text-white ring-2 ring-white shadow-sm`}
          >
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <h1 className="truncate font-display text-[28px] font-bold leading-tight tracking-[-0.6px] text-[#14121a] sm:text-[34px]">
            {name}
          </h1>
          {onEditOrQuickAction && (
            <button
              type="button"
              onClick={onEditOrQuickAction}
              title={quickActionTitle}
              aria-label={quickActionTitle}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#14121a] transition hover:bg-[#F3F4F6] hover:text-[#6D28D9]"
            >
              {quickActionIcon ?? <Pencil className="h-4 w-4" />}
            </button>
          )}
        </div>

        {/* Inline Followers-style Metadata Stats */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-[#6f6d78]">
          {inlineStats.map((stat, idx) => (
            <span key={idx} className="inline-flex items-center gap-1">
              {stat.value !== undefined && (
                <strong className="font-semibold text-[#14121a]">{stat.value}</strong>
              )}
              <span>{stat.label}</span>
            </span>
          ))}
        </div>

        {/* 2-row Soft Pill Badges */}
        <div className="mt-4 flex max-w-xl flex-wrap gap-2">
          {badges.map((badge) => (
            <span
              key={badge.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEBF0] bg-[#FAFAFC] px-3 py-1.5 text-xs font-medium text-[#1F2937] shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
            >
              <span className="shrink-0">{badge.icon}</span>
              <span>{badge.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Right: 3 Stepped Vertical Bar KPI Cards (Snappy Signature) */}
      <div className="grid w-full grid-cols-3 items-end gap-2.5 sm:gap-3.5 lg:w-[400px] xl:w-[440px] shrink-0">
        {kpiBars.map((bar) => {
          const style = toneStyles[bar.tone];
          const clickable = Boolean(bar.onClick);
          const Tag = clickable ? 'button' : 'div';
          return (
            <Tag
              key={bar.id}
              type={clickable ? 'button' : undefined}
              onClick={bar.onClick}
              className={`group flex flex-col justify-between rounded-t-2xl rounded-b-[4px] p-3.5 text-left transition sm:p-4 ${style.bg} ${style.border} ${bar.heightClass} ${
                clickable ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''
              }`}
            >
              <div>
                <p className="truncate text-[11.5px] font-semibold text-[#374151] sm:text-xs">
                  {bar.label}
                </p>
                <span
                  className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold sm:text-[10.5px] ${style.pill}`}
                >
                  {bar.trendDirection === 'up' && (
                    <TrendingUp className={`h-3 w-3 ${style.trendIcon}`} />
                  )}
                  {bar.trendDirection === 'down' && (
                    <TrendingDown className={`h-3 w-3 ${style.trendIcon}`} />
                  )}
                  <span>{bar.trendText}</span>
                </span>
              </div>

              <div className="mt-4">
                <div className="flex items-end justify-between gap-1">
                  <span className="font-display text-[22px] font-semibold leading-none tracking-tight text-[#14121a] sm:text-[28px]">
                    {bar.value}
                  </span>
                  {bar.showArrow && (
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#14121a] transition-transform group-hover:translate-x-0.5" />
                  )}
                </div>
                {bar.sublabel && (
                  <p className="mt-1 truncate text-[10px] font-medium text-[#6f6d78]">
                    {bar.sublabel}
                  </p>
                )}
              </div>
            </Tag>
          );
        })}
      </div>
    </section>
  );
};

/* ==================== 3. Left Insights Header ==================== */
export const SnappyInsightsHeader: React.FC<{
  title: string;
  subtitle: string;
}> = ({ title, subtitle }) => (
  <div className="mb-4">
    <div className="flex items-center gap-1.5">
      <h2 className="font-display text-lg font-bold tracking-tight text-[#14121a] sm:text-xl">
        {title}
      </h2>
      <span
        title="Số liệu tổng hợp trực tiếp từ hệ thống LotusShop"
        className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#3B82F6] text-white"
      >
        <Info className="h-2.5 w-2.5" />
      </span>
    </div>
    <p className="mt-0.5 text-[11.5px] text-[#6f6d78]">{subtitle}</p>
  </div>
);

/* ==================== 4. Dual-Segment Horizontal Bar Chart Card ==================== */
export const DualSegmentBarCard: React.FC<{
  title: string;
  primaryLegend: string;
  secondaryLegend: string;
  rows: DualSegmentRow[];
}> = ({ title, primaryLegend, secondaryLegend, rows }) => (
  <div className="rounded-2xl border border-[#ECEBF0] bg-white p-4 shadow-[0_1px_3px_rgba(17,14,32,0.03)]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-xs font-semibold text-[#14121a]">{title}</h3>
      <div className="flex items-center gap-3 text-[10.5px] font-medium text-[#6f6d78]">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#FDE047]" />
          {primaryLegend}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#E9D5FF]" />
          {secondaryLegend}
        </span>
      </div>
    </div>

    <div className="mt-3.5 space-y-3">
      {rows.map((row) => {
        const p1 = Math.max(0, Math.min(100, row.primaryPercent));
        const p2 = Math.max(0, Math.min(100 - p1, row.secondaryPercent));
        return (
          <div key={row.id}>
            <p className="mb-1 truncate text-[11px] font-medium text-[#6f6d78]">{row.label}</p>
            <div className="flex items-center gap-2.5">
              <div className="flex h-6 flex-1 overflow-hidden rounded-md bg-[#F7F7F9]">
                {p1 > 0 && (
                  <div
                    style={{ width: `${p1}%` }}
                    className="flex items-center justify-end bg-[#FDE047] px-1.5 text-[10px] font-semibold text-[#14121a] transition-all duration-500"
                  >
                    {p1 >= 22 ? row.primaryText ?? `${Math.round(p1)}%` : ''}
                  </div>
                )}
                {p2 > 0 && (
                  <div
                    style={{ width: `${p2}%` }}
                    className="flex items-center justify-end bg-[#EFE3FF] px-1.5 text-[10px] font-semibold text-[#5B21B6] transition-all duration-500"
                  >
                    {p2 >= 22 ? row.secondaryText ?? `${Math.round(p2)}%` : ''}
                  </div>
                )}
              </div>
              <span className="w-14 shrink-0 text-right text-[11.5px] font-bold text-[#14121a]">
                {row.rightText}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

/* ==================== 5. Emerald Horizontal Progress Card ==================== */
export const EmeraldProgressCard: React.FC<{
  title: string;
  rows: EmeraldProgressRow[];
}> = ({ title, rows }) => (
  <div className="rounded-2xl border border-[#ECEBF0] bg-white p-4 shadow-[0_1px_3px_rgba(17,14,32,0.03)]">
    <h3 className="text-xs font-semibold text-[#14121a]">{title}</h3>
    <div className="mt-3.5 space-y-3">
      {rows.map((row) => {
        const width = row.percent <= 0 ? 0 : Math.max(4, Math.min(100, row.percent));
        return (
          <div key={row.id}>
            <p className="mb-1 truncate text-[11px] font-medium text-[#6f6d78]">{row.label}</p>
            <div className="flex items-center gap-2.5">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F3F4F6]">
                {width > 0 && (
                  <div
                    style={{ width: `${width}%` }}
                    className="h-full rounded-full bg-[#10B981] transition-all duration-500"
                  />
                )}
              </div>
              <span className="w-14 shrink-0 text-right text-[11.5px] font-bold text-[#14121a]">
                {row.rightText}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

/* ==================== 6. Bottom-Left Highlight Carousel Card ==================== */
export const HighlightCarouselCard: React.FC<{
  slides: HighlightSlideItem[];
}> = ({ slides }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = slides[activeIdx] ?? slides[0];
  if (!current) return null;

  return (
    <div>
      <button
        type="button"
        onClick={() => setActiveIdx((prev) => (prev + 1) % slides.length)}
        className="w-full rounded-2xl border border-[#ECEBF0] bg-[#F5F5F8] p-4 text-left transition hover:border-[#D4D2E0]"
      >
        <p className="text-[11px] font-medium text-[#6f6d78]">{current.eyebrow}</p>
        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-display text-base font-semibold text-[#14121a]">
              {current.label}
            </p>
            {current.subtext && (
              <p className="mt-0.5 truncate text-[11px] text-[#6f6d78]">{current.subtext}</p>
            )}
          </div>
          <span className="shrink-0 font-display text-3xl font-semibold leading-none tracking-tight text-[#14121a] sm:text-4xl">
            {current.value}
          </span>
        </div>
      </button>

      {slides.length > 1 && (
        <div className="mt-2.5 flex items-center justify-center gap-1.5">
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Xem chỉ số ${slide.label}`}
              onClick={() => setActiveIdx(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeIdx ? 'w-4 bg-[#14121a]' : 'w-1.5 bg-[#D1D5DB] hover:bg-[#9CA3AF]'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/* ==================== 7. Right Board Filter Bar ==================== */
export const SnappyBoardFilterBar: React.FC<{
  title: string;
  tabs: SnappyFilterTab[];
  activeTabId: string;
  onTabChange: (id: string) => void;
  rightAction?: React.ReactNode;
}> = ({ title, tabs, activeTabId, onTabChange, rightAction }) => (
  <div className="mb-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-display text-lg font-bold tracking-tight text-[#14121a] sm:text-xl">
        {title}
      </h2>
      {rightAction}
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      {tabs.map((tab) => {
        const active = tab.id === activeTabId;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              active
                ? 'bg-[#14121a] text-white shadow-sm'
                : 'bg-transparent text-[#6f6d78] hover:bg-[#F3F4F6] hover:text-[#14121a]'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                  active ? 'bg-white/20 text-white' : 'bg-[#F3F4F6] text-[#374151]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  </div>
);
