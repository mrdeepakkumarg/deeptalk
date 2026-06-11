"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Zap, CircleDollarSign } from "lucide-react";

/** Geometric letter mark used instead of trademarked provider logos. */
export function ProviderMark({ provider, size = 40 }) {
  return (
    <div
      className="flex items-center justify-center rounded-xl font-semibold text-white shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: `linear-gradient(135deg, ${provider.color}, ${provider.color}99)`,
        boxShadow: `0 4px 18px ${provider.color}33`,
      }}
      aria-hidden
    >
      {provider.mark}
    </div>
  );
}

/** 3-segment speed / cost indicator. */
export function MeterDots({ level = 1, icon = "speed" }) {
  const Icon = icon === "speed" ? Zap : CircleDollarSign;
  return (
    <span className="inline-flex items-center gap-1.5 text-muted">
      <Icon size={13} strokeWidth={2} />
      <span className="inline-flex gap-[3px]">
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-1 w-3 rounded-full ${
              i <= level ? "bg-accent" : "bg-line"
            }`}
          />
        ))}
      </span>
    </span>
  );
}

export function Modal({ open, onClose, title, children, wide = false }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`w-full ${
              wide ? "sm:max-w-2xl" : "sm:max-w-lg"
            } max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-line bg-surface shadow-2xl`}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.21, 0.61, 0.35, 1] }}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface/95 px-5 py-4 backdrop-blur">
              <h2 className="text-sm font-semibold">{title}</h2>
              <button
                onClick={onClose}
                aria-label="Close"
                className="rounded-lg p-1.5 text-muted transition hover:bg-card hover:text-ink"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect width="32" height="32" rx="9" fill="rgb(124 58 237)" />
      <path
        d="M9 22V10h5.2c3.9 0 6.8 2.4 6.8 6s-2.9 6-6.8 6H9Zm3-2.6h2.1c2.2 0 3.8-1.3 3.8-3.4s-1.6-3.4-3.8-3.4H12v6.8Z"
        fill="white"
      />
      <circle cx="24.5" cy="8.5" r="2.5" fill="rgb(16 185 129)" />
    </svg>
  );
}
