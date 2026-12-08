import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BiCheckCircle, BiErrorCircle, BiInfoCircle, BiShieldQuarter, BiX } from 'react-icons/bi';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    border: 'border-emerald-500/40',
    bg: 'bg-[#121D17]',
    iconBg: 'bg-emerald-500/15 text-emerald-400',
    titleColor: 'text-emerald-300',
    bar: 'bg-emerald-400',
    Icon: BiCheckCircle,
  },
  error: {
    border: 'border-red-500/45',
    bg: 'bg-[#1D1214]',
    iconBg: 'bg-red-500/15 text-red-400',
    titleColor: 'text-red-300',
    bar: 'bg-red-400',
    Icon: BiErrorCircle,
  },
  warning: {
    border: 'border-[#FFC629]/50',
    bg: 'bg-[#1C180E]',
    iconBg: 'bg-[#FFC629]/15 text-[#FFC629]',
    titleColor: 'text-[#FFC629]',
    bar: 'bg-[#FFC629]',
    Icon: BiErrorCircle,
  },
  info: {
    border: 'border-sky-500/40',
    bg: 'bg-[#121922]',
    iconBg: 'bg-sky-500/15 text-sky-400',
    titleColor: 'text-sky-300',
    bar: 'bg-sky-400',
    Icon: BiInfoCircle,
  },
};

function inferToastType(message) {
  const text = String(message || '').toLowerCase();
  if (
    text.includes('success') ||
    text.includes('created') ||
    text.includes('updated') ||
    text.includes('deleted') ||
    text.includes('approved') ||
    text.includes('published') ||
    text.includes('activated') ||
    text.includes('archived') ||
    text.includes('reset') ||
    text.includes('saved') ||
    text.includes('submitted')
  ) {
    return 'success';
  }
  if (
    text.includes('already exist') ||
    text.includes('required') ||
    text.includes('mandatory') ||
    text.includes('compulsory') ||
    text.includes('please ') ||
    text.includes('select ') ||
    text.includes('valid') ||
    text.includes('mismatch') ||
    text.includes('do not match')
  ) {
    return 'warning';
  }
  if (
    text.includes('fail') ||
    text.includes('error') ||
    text.includes('unable') ||
    text.includes('cannot') ||
    text.includes('missing') ||
    text.includes('denied') ||
    text.includes('invalid')
  ) {
    return 'error';
  }
  return 'info';
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const confirmResolverRef = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 4000) => {
    const text = message === undefined || message === null ? '' : String(message).trim();
    if (!text) return;
    const resolvedType = TOAST_STYLES[type] ? type : inferToastType(text);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    setToasts((prev) => [...prev.slice(-4), { id, message: text, type: resolvedType }]);

    if (duration > 0) {
      window.setTimeout(() => {
        dismissToast(id);
      }, duration);
    }
  }, [dismissToast]);

  const toast = useMemo(
    () => ({
      show: (msg, type, duration) => showToast(msg, type, duration),
      success: (msg, duration = 3500) => showToast(msg, 'success', duration),
      error: (msg, duration = 4500) => showToast(msg, 'error', duration),
      warning: (msg, duration = 4200) => showToast(msg, 'warning', duration),
      info: (msg, duration = 3500) => showToast(msg, 'info', duration),
    }),
    [showToast]
  );

  const confirm = useCallback((options) => {
    const config =
      typeof options === 'string'
        ? { message: options }
        : (options || {});

    return new Promise((resolve) => {
      if (confirmResolverRef.current) {
        confirmResolverRef.current(false);
      }
      confirmResolverRef.current = resolve;
      setConfirmState({
        title: config.title || 'Please Confirm',
        message: config.message || 'Are you sure you want to continue?',
        confirmText: config.confirmText || 'Confirm',
        cancelText: config.cancelText || 'Cancel',
        tone: config.tone || 'warning',
      });
    });
  }, []);

  const handleConfirmChoice = useCallback((accepted) => {
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    setConfirmState(null);
    if (resolver) resolver(accepted);
  }, []);

  // Intercept any leftover native window.alert calls globally so "localhost says" never pops up
  useEffect(() => {
    const originalAlert = window.alert;
    window.__appToast = toast;
    window.alert = (msg) => {
      showToast(msg, inferToastType(msg));
    };
    return () => {
      window.alert = originalAlert;
      delete window.__appToast;
    };
  }, [showToast, toast]);

  const value = useMemo(
    () => ({ toast, showToast, dismissToast, confirm }),
    [toast, showToast, dismissToast, confirm]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {typeof document !== 'undefined' &&
        createPortal(
          <>
            {/* Toast Stack */}
            <div
              aria-live="polite"
              className="pointer-events-none fixed right-4 top-4 z-[10000] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:right-6 sm:top-6"
            >
              {toasts.map((item) => {
                const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
                const Icon = style.Icon;
                return (
                  <div
                    key={item.id}
                    role="status"
                    className={`pointer-events-auto relative overflow-hidden rounded-2xl border ${style.border} ${style.bg} p-4 text-white shadow-2xl shadow-black/70 backdrop-blur-md transition-all`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.iconBg}`}>
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-extrabold uppercase tracking-wider ${style.titleColor}`}>
                          {item.type === 'success'
                            ? 'Success'
                            : item.type === 'error'
                              ? 'Error'
                              : item.type === 'warning'
                                ? 'Notice'
                                : 'Info'}
                        </p>
                        <p className="mt-0.5 break-words text-sm font-medium leading-snug text-[#F5F5F5]">
                          {item.message}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => dismissToast(item.id)}
                        aria-label="Close notification"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#9A9A9A] transition hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <BiX size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Global Dark Gold Confirm Dialog */}
            {confirmState && (
              <div className="fixed inset-0 z-[10050] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
                <div className="w-full max-w-md rounded-2xl border border-[#2F2F2F] bg-[#141414] p-6 text-white shadow-2xl shadow-black/80">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                        confirmState.tone === 'danger'
                          ? 'border-red-500/35 bg-red-500/15 text-red-400'
                          : 'border-[#FFC629]/35 bg-[#FFC629]/15 text-[#FFC629]'
                      }`}
                    >
                      <BiShieldQuarter size={22} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-['Cinzel'] text-lg font-extrabold text-[#FFC629]">
                        {confirmState.title}
                      </h3>
                      <p className="mt-2 break-words text-sm leading-relaxed text-[#E5E5E5]">
                        {confirmState.message}
                      </p>
                    </div>
                  </div>
                  <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => handleConfirmChoice(false)}
                      className="rounded-xl border border-[#333333] bg-[#1C1C1C] px-4 py-2.5 text-sm font-semibold text-[#D4D4D4] transition hover:border-[#FFC629]/60 hover:text-white cursor-pointer"
                    >
                      {confirmState.cancelText}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfirmChoice(true)}
                      className={`rounded-xl px-5 py-2.5 text-sm font-extrabold transition cursor-pointer ${
                        confirmState.tone === 'danger'
                          ? 'bg-red-600 text-white hover:bg-red-500'
                          : 'bg-gradient-to-r from-[#FFC629] to-[#FFB703] text-black hover:brightness-110'
                      }`}
                    >
                      {confirmState.confirmText}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>,
          document.body
        )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
