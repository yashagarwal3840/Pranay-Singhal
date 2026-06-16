import React from "react";
import { Lock, HelpCircle, ExternalLink, RefreshCw, X, ShieldAlert } from "lucide-react";
import { motion } from "motion/react";

interface AuthErrorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRetry: () => void;
  errorType: string | null;
}

export default function AuthErrorModal({
  isOpen,
  onClose,
  onRetry,
  errorType
}: AuthErrorModalProps) {
  if (!isOpen) return null;

  const currentUrl = window.location.href;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Dynamic blurred backdrop click-out */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs cursor-pointer"
      />

      {/* Responsive card content */}
      <motion.div
        initial={{ scale: 0.96, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, y: 12, opacity: 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 25 }}
        className="relative bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-3xl p-6 max-w-[420px] w-full shadow-2xl space-y-5 text-slate-900 dark:text-neutral-100 z-10"
      >
        {/* Close button upper right */}
        <button
          onClick={onClose}
          className="absolute right-4.5 top-4.5 p-1.5 bg-neutral-50 dark:bg-neutral-800 border border-gray-150 dark:border-neutral-700/50 rounded-full text-gray-400 hover:text-slate-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
        >
          <X size={14} />
        </button>

        {/* Head */}
        <div className="flex items-center gap-3.5 border-b border-gray-100 dark:border-neutral-800 pb-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-100 dark:border-amber-900/35 shrink-0">
            <ShieldAlert size={20} className="animate-pulse" />
          </div>
          <div>
            <span className="text-[9px] uppercase tracking-wider font-black text-amber-700 dark:text-amber-400 block leading-none mb-10">
              IFrame Sandbox Notice
            </span>
            <h3 className="font-sans font-black text-sm text-[#1b1c1c] dark:text-white leading-none">
              Google Auth Request Interrupted
            </h3>
          </div>
        </div>

        {/* Informative Error Body */}
        <div className="space-y-3 text-xs leading-relaxed">
          <p className="text-gray-600 dark:text-neutral-400 font-medium font-sans">
            Your browser prevented the Google Sign-In popup from authenticating safely.
          </p>

          <div className="bg-neutral-50 dark:bg-neutral-950/40 border border-gray-150/85 dark:border-neutral-800 rounded-2xl p-3.5 space-y-2 text-[11px] text-gray-500 dark:text-neutral-550">
            <div className="flex gap-2">
              <Lock size={14} className="text-orange-650 dark:text-orange-400 shrink-0 mt-0.5" />
              <span>
                <strong>Why?</strong> The active preview pane is embedded inside an <strong>iframe sandbox</strong>. Most modern web engines block popup auth redirects from within iframes to defend user session tokens.
              </span>
            </div>
            <div className="flex gap-2">
              <HelpCircle size={14} className="text-indigo-650 dark:text-[#a5b4fc] shrink-0 mt-0.5" />
              <span>
                <strong>How to fix:</strong> Open the application in a direct standalone browser window where Google redirects are fully allowed.
              </span>
            </div>
          </div>
        </div>

        {/* Actions Controls container block */}
        <div className="flex flex-col gap-2 pt-1">
          {/* Main action: New Tab link */}
          <a
            href={currentUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="w-full py-3 bg-[#006e1c] hover:bg-[#005313] text-white flex items-center justify-center gap-1.5 font-extrabold text-xs rounded-xl shadow-md shadow-emerald-100 dark:shadow-none transition-all cursor-pointer text-center"
          >
            <span>Open standalone Tab</span>
            <ExternalLink size={13} />
          </a>

          <div className="flex gap-2">
            {/* Retry button */}
            <button
              onClick={() => {
                onClose();
                setTimeout(() => {
                  onRetry();
                }, 300);
              }}
              className="flex-1 py-2.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700/60 text-gray-700 dark:text-neutral-300 flex items-center justify-center gap-1 font-bold text-xs rounded-xl hover:bg-neutral-50 dark:hover:bg-neutral-750 transition-all cursor-pointer"
            >
              <RefreshCw size={12} className="text-gray-400" />
              <span>Retry Pop-up</span>
            </button>

            {/* Offline Mode / Close */}
            <button
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-50 dark:bg-neutral-950/60 text-gray-400 dark:text-neutral-500 font-bold text-xs rounded-xl hover:text-gray-600 dark:hover:text-neutral-300 transition-all cursor-pointer"
            >
              Dismiss (Local Offline)
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
