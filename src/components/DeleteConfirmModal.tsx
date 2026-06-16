import React from "react";
import { Trash2, AlertTriangle, X } from "lucide-react";
import { motion } from "motion/react";

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  itemName: string;
  itemType?: "pantry" | "grocery" | "all-completed";
}

export default function DeleteConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  itemName,
  itemType = "pantry"
}: DeleteConfirmModalProps) {
  if (!isOpen) return null;

  const typeLabel = itemType === "pantry" 
    ? "Pantry Inventory" 
    : itemType === "all-completed" 
      ? "Checked Items"
      : "Shopping Checklist";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Click-out backdrop with fluid opacity filter */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-xs cursor-pointer"
      />

      {/* Modal Card content responsive bento style */}
      <motion.div
        initial={{ scale: 0.95, y: 15, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: 15, opacity: 0 }}
        transition={{ type: "spring", stiffness: 350, damping: 26 }}
        className="relative bg-[#fcf9f8] dark:bg-neutral-900 border border-gray-200/80 dark:border-neutral-800 rounded-3xl p-5 max-w-[390px] w-full shadow-2xl space-y-4 text-slate-900 dark:text-neutral-100 z-10"
      >
        {/* Close Button X */}
        <button
          onClick={onClose}
          className="absolute right-4.5 top-4.5 p-1.5 bg-white dark:bg-neutral-800 border border-gray-150 dark:border-neutral-700/50 rounded-full text-gray-400 hover:text-slate-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
        >
          <X size={14} />
        </button>

        {/* Header alert layout */}
        <div className="flex items-center gap-3 border-b border-gray-100 dark:border-neutral-800 pb-3">
          <div className="w-10 h-10 rounded-2xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 flex items-center justify-center border border-red-100/50 dark:border-red-900/30 shrink-0">
            <AlertTriangle size={18} className="animate-pulse" />
          </div>
          <div>
            <span className="text-[9px] uppercase tracking-wider font-extrabold text-red-650 dark:text-red-400 block leading-none mb-1">
              Confirm Action
            </span>
            <h3 className="font-sans font-black text-sm text-[#1b1c1c] dark:text-white leading-none">
              {itemType === "all-completed" ? "Clear Checklist" : "Delete Item"}
            </h3>
          </div>
        </div>

        {/* Message */}
        <div className="space-y-2 text-xs">
          <p className="text-gray-500 dark:text-neutral-400 leading-relaxed font-medium">
            {itemType === "all-completed" ? (
              <span>
                Are you sure you want to permanently clear all completed shopping list items from your checklist?
              </span>
            ) : (
              <span>
                Are you sure you want to permanently remove <strong className="text-slate-800 dark:text-white font-extrabold font-sans">"{itemName}"</strong> from your <span className="font-bold text-[#006e1c] dark:text-emerald-400">{typeLabel}</span>?
              </span>
            )}
          </p>
          <p className="text-[10px] text-amber-600 font-bold bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 rounded-xl p-2.5 flex items-start gap-1.5">
            <Trash2 size={11} className="shrink-0 mt-0.5" />
            <span>Warning: This action will purge the logged counts and cannot be undone.</span>
          </p>
        </div>

        {/* Action Button Controls */}
        <div className="flex gap-2.5 pt-1.5 border-t border-gray-100 dark:border-neutral-800">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700/60 rounded-xl font-bold text-xs text-gray-500 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-750 transition-all cursor-pointer active:scale-98"
          >
            Keep It
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-extrabold text-xs transition-all cursor-pointer active:scale-98 shadow-md shadow-red-200/20"
          >
            Destroy Forever
          </button>
        </div>
      </motion.div>
    </div>
  );
}
