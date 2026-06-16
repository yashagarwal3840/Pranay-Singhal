import React, { useState } from "react";
import { X, Mic, Play, Sparkles, HelpCircle } from "lucide-react";
import { motion } from "motion/react";

interface VoiceSimulatorModalProps {
  onClose: () => void;
  onSimulate: (phrase: string) => void;
}

export default function VoiceSimulatorModal({
  onClose,
  onSimulate
}: VoiceSimulatorModalProps) {
  const [typedPhrase, setTypedPhrase] = useState("");

  const presetPhrases = [
    "3 Milk bottles",
    "2 Slices of fresh Bread",
    "5 fresh Salmon steaks",
    "1 bag of Organic Spinach",
    "12 fresh eggs",
    "4 ripe Avocados",
    "1 packet Italian Pasta",
    "2 bottles of Tomato Sauce"
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typedPhrase.trim()) {
      onSimulate(typedPhrase.trim());
      onClose();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="fixed inset-0 bg-black/80 backdrop-blur-md flex justify-center items-center z-50 p-4 select-none"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="bg-[#1b1c1c] text-white w-full max-w-[440px] rounded-3xl overflow-hidden custom-shadow flex flex-col border border-white/10"
      >
        
        {/* Header */}
        <div className="p-4 border-b border-white/5 flex justify-between items-center bg-[#131414]">
          <div className="flex items-center gap-2">
            <Mic size={16} className="text-[#006e1c] animate-pulse" />
            <h3 className="font-sans font-black text-xs tracking-wider uppercase">Voice Assistant Console</h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-full cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Info box explaining sandbox constraints */}
        <div className="p-4 bg-orange-500/10 border-b border-orange-500/20 text-orange-400 text-[11px] leading-relaxed flex gap-2 w-full">
          <HelpCircle size={14} className="shrink-0 mt-0.5" />
          <p>
            Browser Speech Recognition is often restricted inside iframe development sandboxes.
            We've activated this <strong>Smart Parse Simulator</strong> to let you test our voice-to-pantry AI engine seamlessly!
          </p>
        </div>

        {/* Preset list */}
        <div className="p-5 space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Simulation Presets</span>
            <p className="text-[11px] text-gray-500">Tap a preset to see how the voice semantic parser extracts quantity, unit, name, and shelf life:</p>
          </div>

          <div className="grid grid-cols-2 gap-2 max-h-[180px] overflow-y-auto pr-1">
            {presetPhrases.map((phrase, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onSimulate(phrase);
                  onClose();
                }}
                className="p-2.5 bg-neutral-900 border border-white/5 rounded-xl text-left hover:bg-neutral-800 text-xs text-white font-medium transition-colors flex items-center justify-between hover:border-[#4caf50]"
              >
                <span className="truncate">{phrase}</span>
                <Play size={10} className="text-[#006e1c] opacity-60 ml-1 shrink-0" />
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3 pt-3 border-t border-white/5">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Type Custom Spoken Phrase</label>
              <p className="text-[11px] text-gray-500">Type any combination e.g., "5 fresh garlic cloves" or "2 cartons whipping cream":</p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Type a spoken phrase..."
                value={typedPhrase}
                onChange={(e) => setTypedPhrase(e.target.value)}
                className="bg-neutral-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-green-500 flex-1 font-sans"
              />
              <button
                type="submit"
                disabled={!typedPhrase.trim()}
                className="px-4 py-2.5 bg-[#006e1c] hover:bg-[#005313] disabled:opacity-45 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0"
              >
                <Sparkles size={12} />
                Parse
              </button>
            </div>
          </form>
        </div>

      </motion.div>
    </motion.div>
  );
}
