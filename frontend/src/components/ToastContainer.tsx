import React from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const STYLE_MAP: Record<
  ToastMessage['type'],
  { ring: string; accent: string; badge: string; icon: React.ReactNode }
> = {
  success: {
    ring: 'ring-[#12a163]/40',
    accent: 'bg-[#12a163]',
    badge: 'bg-[#12a163]/15 text-[#34d399]',
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
  error: {
    ring: 'ring-[#ff559d]/45',
    accent: 'bg-[#ff559d]',
    badge: 'bg-[#ff559d]/15 text-[#ff76b3]',
    icon: <AlertCircle className="h-4 w-4" />,
  },
  warning: {
    ring: 'ring-[#ffce2b]/45',
    accent: 'bg-[#ffce2b]',
    badge: 'bg-[#ffce2b]/15 text-[#ffce2b]',
    icon: <AlertTriangle className="h-4 w-4" />,
  },
  info: {
    ring: 'ring-[#5e27f7]/45',
    accent: 'bg-[#5e27f7]',
    badge: 'bg-[#5e27f7]/20 text-[#a588ff]',
    icon: <Info className="h-4 w-4" />,
  },
};

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  const content = (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-5 z-[90] flex w-full max-w-sm flex-col gap-2.5 pl-4 sm:right-5 sm:pl-0"
    >
      {toasts.map((toast) => {
        const style = STYLE_MAP[toast.type];
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-[18px] bg-[#0d0b14]/95 p-3.5 text-white shadow-[0_20px_48px_rgba(13,11,20,0.3)] ring-1 backdrop-blur-md transition-all ${style.ring}`}
          >
            <span className={`absolute bottom-0 left-0 top-0 w-1 ${style.accent}`} />
            <div
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.badge}`}
            >
              {style.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold leading-snug text-white">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-white/75">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-lg p-1 text-white/60 transition hover:bg-white/10 hover:text-white"
              aria-label="Đóng thông báo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
