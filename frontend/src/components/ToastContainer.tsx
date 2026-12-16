import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const TOAST_VISIBLE_MS = 3000;
const TOAST_FADE_MS = 360;

const STYLE_MAP: Record<
  ToastMessage['type'],
  {
    gradient: string;
    border: string;
    shadow: string;
    iconColor: string;
    gridColor: string;
    icon: React.ReactNode;
  }
> = {
  success: {
    gradient: 'linear-gradient(96deg, #E8FDF2 0%, #F5FEFA 42%, #FFFFFF 100%)',
    border: 'border-[#C6F4DB]',
    shadow: 'shadow-[0_10px_30px_rgba(22,163,74,0.10),0_2px_8px_rgba(17,24,39,0.04)]',
    iconColor: 'text-[#16A34A]',
    gridColor: 'rgba(22, 163, 74, 0.055)',
    icon: <CheckCircle2 className="h-[22px] w-[22px] stroke-[1.9]" />,
  },
  info: {
    gradient: 'linear-gradient(96deg, #EAF7FF 0%, #F5FBFF 42%, #FFFFFF 100%)',
    border: 'border-[#C7E7FE]',
    shadow: 'shadow-[0_10px_30px_rgba(14,165,233,0.10),0_2px_8px_rgba(17,24,39,0.04)]',
    iconColor: 'text-[#0EA5E9]',
    gridColor: 'rgba(14, 165, 233, 0.055)',
    icon: <Info className="h-[22px] w-[22px] stroke-[1.9]" />,
  },
  error: {
    gradient: 'linear-gradient(96deg, #FFF0F2 0%, #FFF7F8 42%, #FFFFFF 100%)',
    border: 'border-[#FFD5DC]',
    shadow: 'shadow-[0_10px_30px_rgba(239,68,68,0.10),0_2px_8px_rgba(17,24,39,0.04)]',
    iconColor: 'text-[#EF4444]',
    gridColor: 'rgba(239, 68, 68, 0.055)',
    icon: <AlertCircle className="h-[22px] w-[22px] stroke-[1.9]" />,
  },
  warning: {
    gradient: 'linear-gradient(96deg, #FFFBEB 0%, #FFFDF5 42%, #FFFFFF 100%)',
    border: 'border-[#FDE68A]',
    shadow: 'shadow-[0_10px_30px_rgba(245,158,11,0.10),0_2px_8px_rgba(17,24,39,0.04)]',
    iconColor: 'text-[#F59E0B]',
    gridColor: 'rgba(245, 158, 11, 0.06)',
    icon: <AlertTriangle className="h-[22px] w-[22px] stroke-[1.9]" />,
  },
};

const ToastItem: React.FC<{
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}> = ({ toast, onDismiss }) => {
  const [phase, setPhase] = useState<'entering' | 'visible' | 'leaving'>('entering');
  const dismissedRef = useRef(false);

  const triggerClose = useCallback(
    (fadeMs = TOAST_FADE_MS) => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      setPhase('leaving');
      window.setTimeout(() => {
        onDismiss(toast.id);
      }, fadeMs);
    },
    [onDismiss, toast.id]
  );

  useEffect(() => {
    const enterRaf = window.requestAnimationFrame(() => {
      setPhase('visible');
    });
    const autoTimer = window.setTimeout(() => {
      triggerClose(TOAST_FADE_MS);
    }, TOAST_VISIBLE_MS);

    return () => {
      window.cancelAnimationFrame(enterRaf);
      window.clearTimeout(autoTimer);
    };
  }, [triggerClose]);

  const style = STYLE_MAP[toast.type];

  const motionClass =
    phase === 'entering'
      ? 'translate-x-4 scale-[0.98] opacity-0'
      : phase === 'leaving'
        ? 'translate-x-3 scale-[0.98] opacity-0'
        : 'translate-x-0 scale-100 opacity-100';

  return (
    <div
      style={{ background: style.gradient }}
      className={`lotus-toast-card pointer-events-auto relative flex w-full items-start gap-3.5 overflow-hidden rounded-[16px] border py-3.5 pl-4 pr-10 transition-all duration-300 ease-out ${style.border} ${style.shadow} ${motionClass}`}
    >
      {/* Subtle right-side geometric tile pattern matching sample */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-32 opacity-90"
        style={{
          backgroundImage: `linear-gradient(to right, ${style.gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${style.gridColor} 1px, transparent 1px)`,
          backgroundSize: '18px 18px',
          maskImage: 'linear-gradient(to left, rgba(0,0,0,0.9), transparent)',
          WebkitMaskImage: 'linear-gradient(to left, rgba(0,0,0,0.9), transparent)',
        }}
      />

      {/* Outlined Status Icon */}
      <div className={`relative z-10 mt-0.5 shrink-0 ${style.iconColor}`}>{style.icon}</div>

      {/* Text Content */}
      <div className="relative z-10 min-w-0 flex-1">
        <p className="text-[13.5px] font-semibold leading-snug text-[#111827]">{toast.title}</p>
        {toast.description && (
          <p className="mt-1 text-[12.5px] leading-relaxed text-[#6B7280]">{toast.description}</p>
        )}
      </div>

      {/* Quick Close X Button at Top-Right Corner */}
      <button
        type="button"
        onClick={() => triggerClose(220)}
        className="absolute right-2.5 top-2.5 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#9CA3AF] transition hover:bg-black/5 hover:text-[#374151]"
        aria-label="Đóng thông báo"
        title="Đóng thông báo"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  const content = (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 left-4 z-[95] flex w-[calc(100vw-2rem)] max-w-[380px] flex-col gap-2.5 sm:bottom-6 sm:left-6"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
