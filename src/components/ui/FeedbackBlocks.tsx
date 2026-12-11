import React from 'react';
import { AlertTriangle, RotateCcw, SearchX } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  action,
}) => (
  <div className="flex flex-col gap-4 border-b border-[#2B2B31] pb-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0 max-w-2xl">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
        {title}
      </h1>
      <p className="mt-1.5 text-sm leading-relaxed text-[#A6A29A]">{subtitle}</p>
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

interface EmptyStateProps {
  title: string;
  actionLabel: string;
  onReset: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  actionLabel,
  onReset,
}) => (
  <div className="flex flex-col items-center justify-center rounded-lg border border-[#2B2B31] bg-[#18181B] px-6 py-12 text-center">
    <SearchX className="h-7 w-7 text-[#A6A29A]" aria-hidden="true" />
    <p className="mt-3 text-sm font-medium text-[#F5F3EE]">{title}</p>
    <button
      type="button"
      onClick={onReset}
      className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md border border-[#2B2B31] bg-[#202024] px-4 py-2 text-xs font-medium text-[#F5F3EE] transition-colors hover:border-[#D4AF37]/60 hover:text-[#D4AF37] whitespace-nowrap shrink-0"
    >
      <RotateCcw className="h-3.5 w-3.5" />
      <span>{actionLabel}</span>
    </button>
  </div>
);

interface ErrorBannerProps {
  title: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  title,
  message,
  retryLabel,
  onRetry,
}) => (
  <div
    role="alert"
    className="flex flex-col gap-4 rounded-lg border border-red-500/35 bg-red-950/20 p-5 sm:flex-row sm:items-center sm:justify-between"
  >
    <div className="flex items-start gap-3">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
      <div>
        <h3 className="text-sm font-semibold text-[#F5F3EE]">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#A6A29A]">{message}</p>
      </div>
    </div>
    {onRetry && retryLabel && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border border-red-400/40 bg-[#18181B] px-4 py-2 text-xs font-medium text-[#F5F3EE] transition-colors hover:border-[#D4AF37] whitespace-nowrap"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>{retryLabel}</span>
      </button>
    )}
  </div>
);

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div
    aria-busy="true"
    className="overflow-hidden rounded-lg border border-[#2B2B31] bg-[#18181B]"
  >
    <div className="border-b border-[#2B2B31] bg-[#202024] px-4 py-3">
      <div className="h-4 w-48 rounded bg-[#2B2B31] animate-pulse" />
    </div>
    <div className="divide-y divide-[#2B2B31]">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex h-11 items-center justify-between gap-4 px-4">
          <div className="h-3.5 w-1/3 rounded bg-[#26262C] animate-pulse" />
          <div className="h-3.5 w-1/4 rounded bg-[#26262C] animate-pulse" />
          <div className="h-3.5 w-20 rounded bg-[#26262C] animate-pulse" />
        </div>
      ))}
    </div>
  </div>
);
