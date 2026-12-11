import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const ModalDialog: React.FC<ModalDialogProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nexora-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} border border-[#2B2B31] bg-[#18181B] rounded-lg shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#2B2B31] px-6 py-4">
          <div className="min-w-0">
            <h2
              id="nexora-modal-title"
              className="font-display text-base font-semibold text-[#F5F3EE]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs text-[#A6A29A] leading-relaxed">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#2B2B31] text-[#A6A29A] transition-colors hover:border-[#D4AF37]/50 hover:text-[#F5F3EE] focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[78vh] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};
