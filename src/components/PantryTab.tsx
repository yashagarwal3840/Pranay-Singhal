import React, { useState, useRef } from "react";
import { PantryItem, PantryItemStatus } from "../types";
import { Plus, Trash2, Camera, Calendar, Sparkles, SlidersHorizontal, Loader2, ArrowRightLeft, Info, HelpCircle, Mic, MicOff, ArrowUpDown } from "lucide-react";
import { scanReceiptOrImage } from "../services";
import VoiceSimulatorModal from "./VoiceSimulatorModal";
import DeleteConfirmModal from "./DeleteConfirmModal";
import { motion, AnimatePresence } from "motion/react";

interface PantryTabProps {
  items: PantryItem[];
  onAddItem: (item: Omit<PantryItem, "id" | "status">) => void;
  onUpdatePercent: (id: string, percent: number) => void;
  onDeleteItem: (id: string) => void;
  onBulkAdd: (scanItems: { name: string; category: string; quantity: number; unit: string; expiryDays: number }[]) => void;
}

export default function PantryTab({
  items,
  onAddItem,
  onUpdatePercent,
  onDeleteItem,
  onBulkAdd
}: PantryTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [sortBy, setSortBy] = useState<"expiry" | "category">("expiry");
  const [searchQuery, setSearchQuery] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Deletion Confirmation Modal states
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string; name: string } | null>(null);

  // Manual Add Form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("Vegetables & Fruits");
  const [formQty, setFormQty] = useState(1);
  const [formUnit, setFormUnit] = useState("pcs");
  const [formExpiryDays, setFormExpiryDays] = useState(7);

  // New states for voice interaction & camera barcode parser
  const [isListening, setIsListening] = useState(false);
  const [spokenStatus, setSpokenStatus] = useState("");
  const [showVoiceSimulator, setShowVoiceSimulator] = useState(false);

  const categories = ["All", "Vegetables & Fruits", "Dairy & Eggs", "Meat & Seafood", "Pantry & Grains", "Bakery", "Condiments & Sauces"];

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + Number(formExpiryDays));

    onAddItem({
      name: formName,
      category: formCategory,
      quantity: Number(formQty),
      unit: formUnit,
      addedDate: new Date().toISOString(),
      expiryDate: expiryDate.toISOString(),
      percentageLeft: 100
    });

    // Reset Form
    setFormName("");
    setFormQty(1);
    setFormExpiryDays(7);
    setShowAddForm(false);
  };

  // Voice recognition and parsing logic
  const parseSpokenText = (transcript: string) => {
    const text = transcript.toLowerCase().trim();
    let quantity = 1;
    let unit = "pcs";
    let name = transcript;
    let category = "Vegetables & Fruits";
    let expiryDays = 7;

    const qtyMatch = text.match(/^(\d+(?:\.\d+)?)\s*(.+)$/);
    if (qtyMatch) {
      quantity = Number(qtyMatch[1]);
      name = qtyMatch[2];
    }

    const lowerName = name.toLowerCase();
    if (lowerName.includes("milk") || lowerName.includes("yogurt") || lowerName.includes("cheese") || lowerName.includes("egg") || lowerName.includes("cream")) {
      category = "Dairy & Eggs";
      expiryDays = 5;
      unit = lowerName.includes("milk") || lowerName.includes("cream") ? "bottle" : "pack";
    } else if (lowerName.includes("beef") || lowerName.includes("chicken") || lowerName.includes("pork") || lowerName.includes("fish") || lowerName.includes("salmon") || lowerName.includes("shrimp") || lowerName.includes("meat")) {
      category = "Meat & Seafood";
      expiryDays = 3;
      unit = "pack";
    } else if (lowerName.includes("pasta") || lowerName.includes("rice") || lowerName.includes("flour") || lowerName.includes("sugar") || lowerName.includes("cereal") || lowerName.includes("grain") || lowerName.includes("garlic")) {
      category = "Pantry & Grains";
      expiryDays = 30;
      unit = "pack";
    } else if (lowerName.includes("bread") || lowerName.includes("croissant") || lowerName.includes("bun") || lowerName.includes("pastry") || lowerName.includes("loaf")) {
      category = "Bakery";
      expiryDays = 4;
      unit = "pcs";
    } else if (lowerName.includes("sauce") || lowerName.includes("ketchup") || lowerName.includes("mustard") || lowerName.includes("mayo") || lowerName.includes("oil") || lowerName.includes("vinegar")) {
      category = "Condiments & Sauces";
      expiryDays = 90;
      unit = "bottle";
    } else {
      category = "Vegetables & Fruits";
      expiryDays = 7;
      unit = "pcs";
    }

    name = name.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    return { name, quantity, unit, category, expiryDays };
  };

  const handleSpeechFallback = (customMessage?: string) => {
    setIsListening(false);
    setSpokenStatus(customMessage || "Opening speech simulator console...");
    setShowVoiceSimulator(true);
    setTimeout(() => setSpokenStatus(""), 4000);
  };

  const handleSimulatedPhrase = (phrase: string) => {
    setSpokenStatus(`Pantry Engine parsed: "${phrase}"`);
    const parsed = parseSpokenText(phrase);
    setShowAddForm(true);
    setFormName(parsed.name);
    setFormCategory(parsed.category);
    setFormQty(parsed.quantity);
    setFormUnit(parsed.unit);
    setFormExpiryDays(parsed.expiryDays);
    setTimeout(() => setSpokenStatus(""), 2500);
  };

  const startSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      handleSpeechFallback("Speech Recognition not supported in browser. Opening smart voice simulator...");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setSpokenStatus("Listening... Speak a phrase like '3 fresh avocados'");
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        if (event.error === "not-allowed") {
          handleSpeechFallback("Microphone permission blocked/not-allowed. Accessing voice simulator...");
        } else if (event.error === "no-speech") {
          setIsListening(false);
          setSpokenStatus("No speech detected. Opening helper voice simulator console...");
          setShowVoiceSimulator(true);
          setTimeout(() => setSpokenStatus(""), 3500);
        } else {
          handleSpeechFallback(`Speech recognition failed (${event.error}). Launching voice simulator...`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onresult = (event: any) => {
        const resultText = event.results[0][0].transcript;
        handleSimulatedPhrase(resultText);
      };

      recognition.start();
    } catch (err: any) {
      console.error("Speech Recognition initialization failed:", err);
      handleSpeechFallback("Voice recognition access denied. Launching voice simulator control...");
    }
  };

  // Trigger Gemini Scan receipt
  const handleScanClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    setScanMessage("Preprocessing image...");

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        
        setScanMessage("AIGemini identifying ingredients...");
        const result = await scanReceiptOrImage(base64String);

        if (result.items && result.items.length > 0) {
          onBulkAdd(result.items);
          alert(`Successfully scanned & logged ${result.items.length} items! ${result.scannedViaMock ? "(Using offline visual scan simulator)" : "(Analyzed using live Gemini AI)"}`);
        } else {
          alert("We couldn't read any pantry items in that picture. Ensure the image is crisp and try again.");
        }
        setIsScanning(false);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      console.error(err);
      alert("Error scanning image: " + err.message);
      setIsScanning(false);
    }
  };

  // Filter and Sort Items by Expiry Date
  const filteredAndSortedItems = [...items]
    .filter(item => {
      const matchesCat = selectedCategory === "All" || item.category === selectedCategory;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || item.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesSearch;
    })
    .sort((a, b) => {
      const dateA = new Date(a.expiryDate).getTime();
      const dateB = new Date(b.expiryDate).getTime();
      return sortOrder === "asc" ? dateA - dateB : dateB - dateA;
    });

  // Calculate Grouped category sections
  const standardCategories = categories.slice(1);
  const itemsByCategory: Record<string, PantryItem[]> = {};

  filteredAndSortedItems.forEach((item) => {
    const cat = standardCategories.includes(item.category) ? item.category : "Other";
    if (!itemsByCategory[cat]) {
      itemsByCategory[cat] = [];
    }
    itemsByCategory[cat].push(item);
  });

  const activeGroupCategories = [
    ...standardCategories.filter(cat => itemsByCategory[cat] && itemsByCategory[cat].length > 0),
    ...(itemsByCategory["Other"] && itemsByCategory["Other"].length > 0 ? ["Other"] : [])
  ];

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Vegetables & Fruits": return "eco";
      case "Dairy & Eggs": return "liquor";
      case "Meat & Seafood": return "restaurant";
      case "Pantry & Grains": return "grain";
      case "Bakery": return "bakery_dining";
      case "Condiments & Sauces": return "soup_kitchen";
      default: return "shopping_basket";
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Search and Action Bar */}
      <div className="flex flex-col gap-3 min-vw-card min-[540px]:flex-row min-[540px]:items-center">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search ingredients, dairy..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white rounded-2xl p-3.5 pl-10 pr-4 border border-[#eae7e7] text-sm focus:outline-none focus:border-[#006e1c] focus:ring-1 focus:ring-[#006e1c] shadow-xs"
          />
          <span className="material-symbols-outlined absolute left-3.5 top-3.5 text-gray-400 font-normal">
            search
          </span>
        </div>

        <div className="flex items-center justify-between gap-2.5 min-[540px]:justify-start shrink-0">
          <div className="flex gap-2 items-center">
            {/* Voice to text button */}
            <button
              type="button"
              onClick={startSpeechRecognition}
              className={`h-11 w-11 border rounded-2xl flex items-center justify-center transition-colors cursor-pointer active:scale-95 shrink-0 ${
                isListening
                  ? "bg-red-50 text-red-600 border-red-200 animate-pulse"
                  : "bg-white hover:bg-neutral-50 border-[#eae7e7] text-[#006e1c] shadow-xs"
              }`}
              title="Voice Add (Speech-to-Text)"
            >
              <Mic size={18} />
            </button>
            
            {/* receipt scan trigger button */}
            <button
              type="button"
              onClick={handleScanClick}
              disabled={isScanning}
              className="bg-white hover:bg-neutral-50 h-11 w-11 border border-[#eae7e7] rounded-2xl flex items-center justify-center text-[#006e1c] transition-colors cursor-pointer active:scale-95 disabled:opacity-50 shrink-0 shadow-xs"
              title="Scan items / Receipt"
            >
              {isScanning ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                <Camera size={18} />
              )}
            </button>
          </div>

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-[#006e1c] hover:bg-[#005313] text-white font-bold font-sans text-xs rounded-2xl h-11 px-4 flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-95 shadow-md shadow-emerald-200/40"
          >
            <Plus size={16} /> Add Item
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Voice Assistant Status Overlay */}
      {spokenStatus && (
        <div className="bg-orange-50 border border-orange-100 rounded-2xl p-3.5 flex items-center gap-3 animate-fade-in">
          <div className="relative flex h-3 w-3 select-none">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500"></span>
          </div>
          <span className="text-xs font-bold font-sans text-orange-850">{spokenStatus}</span>
        </div>
      )}

      {isScanning && (
        <div className="bg-[#4caf50]/10 border border-[#4caf50]/20 rounded-2xl p-4 text-center space-y-2 animate-pulse">
          <Loader2 className="animate-spin text-[#006e1c] mx-auto" size={28} />
          <p className="font-semibold text-sm text-[#006e1c]">{scanMessage}</p>
          <p className="text-xs text-gray-500">Gemini is extracting items, setting categories, and estimating shelf lives...</p>
        </div>
      )}

      {/* Manual Add Form toggled component */}
      {showAddForm && (
        <form onSubmit={handleManualSubmit} className="bg-white border border-[#eae7e7] custom-shadow rounded-2xl p-4 space-y-4">
          <h3 className="font-sans font-bold text-sm text-[#1b1c1c] flex items-center justify-between border-b border-gray-100 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-sm font-normal text-[#006e1c]">shopping_basket</span>
              Add Pantry Item
            </div>
            
            {/* Quick dictation trigger flag */}
            <button
              type="button"
              onClick={startSpeechRecognition}
              className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 font-semibold ${
                isListening 
                  ? "bg-red-50 border-red-200 text-red-600 animate-pulse" 
                  : "bg-gray-50 border-gray-200 text-gray-500 hover:text-slate-800"
              }`}
            >
              <Mic size={12} />
              {isListening ? "Listening..." : "Dictate"}
            </button>
          </h3>
          <div className="grid grid-cols-2 gap-3 pb-2">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-gray-400 mb-1">ITEM NAME</label>
              <input
                type="text"
                required
                placeholder="e.g. Sharp Cheddar, Baby Broccoli"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full bg-[#f6f3f2] rounded-xl p-2.5 border border-transparent text-sm focus:bg-white focus:border-[#006e1c] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 mb-1">CATEGORY</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full bg-[#f6f3f2] rounded-xl p-2.5 border border-transparent text-sm focus:bg-white focus:border-[#006e1c] focus:outline-none"
              >
                {categories.slice(1).map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 mb-1">EXPIRY (DAYS FROM TODAY)</label>
              <input
                type="number"
                min="1"
                required
                value={formExpiryDays}
                onChange={(e) => setFormExpiryDays(Number(e.target.value))}
                className="w-full bg-[#f6f3f2] rounded-xl p-2.5 border border-transparent text-sm focus:bg-white focus:border-[#006e1c] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 mb-1">QUANTITY</label>
              <input
                type="number"
                min="0.1"
                step="any"
                required
                value={formQty}
                onChange={(e) => setFormQty(Number(e.target.value))}
                className="w-full bg-[#f6f3f2] rounded-xl p-2.5 border border-transparent text-sm focus:bg-white focus:border-[#006e1c] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 mb-1">UNIT</label>
              <input
                type="text"
                placeholder="pcs, pack, g, bottle"
                value={formUnit}
                onChange={(e) => setFormUnit(e.target.value)}
                className="w-full bg-[#f6f3f2] rounded-xl p-2.5 border border-transparent text-sm focus:bg-white focus:border-[#006e1c] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex gap-2 justify-end pt-2 border-t border-[#eae7e7]">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 border border-[#eae7e7] rounded-xl font-semibold text-xs text-gray-500 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#006e1c] hover:bg-[#005313] text-white rounded-xl font-bold text-xs cursor-pointer"
            >
              Add Item
            </button>
          </div>
        </form>
      )}

      {/* Category Pills line */}
      <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1.5 w-full border-b border-gray-150">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`whitespace-nowrap px-4 py-2 text-xs font-bold rounded-full transition-all cursor-pointer ${
              selectedCategory === cat
                ? "bg-[#006e1c] text-white shadow-sm"
                : "bg-white text-gray-500 border border-[#eae7e7]/60 hover:bg-[#f6f3f2]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Dynamic Sorting options and Group by option blocks */}
      <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center justify-between gap-3 bg-white border border-[#eae7e7]/60 rounded-2xl p-3 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Storage Layout:</span>
          <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setSortBy("expiry")}
              className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                sortBy === "expiry" ? "bg-white text-[#006e1c] shadow-sm" : "text-gray-400 hover:text-slate-650"
              }`}
            >
              Freshness Order
            </button>
            <button
              type="button"
              onClick={() => setSortBy("category")}
              className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                sortBy === "category" ? "bg-white text-[#006e1c] shadow-sm" : "text-gray-400 hover:text-slate-650"
              }`}
            >
              Group Categories 📦
            </button>
          </div>
        </div>

        {sortBy === "expiry" ? (
          <button
            type="button"
            onClick={() => setSortOrder(prev => prev === "asc" ? "desc" : "asc")}
            className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-[#006e1c]/5 hover:bg-[#006e1c]/10 text-[#006e1c] rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer max-w-fit shadow-xs border border-transparent"
            title={`Sort expiry ${sortOrder === "asc" ? "descending" : "ascending"}`}
          >
            <ArrowUpDown size={13} />
            <span>Expiry: {sortOrder === "asc" ? "Earliest First" : "Latest First"}</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 text-[10px] font-bold font-mono text-[#006e1c] bg-[#006e1c]/5 px-2.5 py-1.5 rounded-xl self-start min-[480px]:self-auto border border-[#006e1c]/10">
            <span>Sections Enabled</span>
          </div>
        )}
      </div>

      {/* Pantry List Section */}
      <div className="space-y-4">
        {filteredAndSortedItems.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border border-[#eae7e7] rounded-2xl p-8 text-center text-gray-500 space-y-2 animate-fade-in"
          >
            <span className="material-symbols-outlined text-4xl text-gray-300 font-normal">kitchen</span>
            <p className="font-sans font-bold text-sm">No items match your filters</p>
            <p className="text-xs">Add elements manually or snap an input picture using recipe logs!</p>
          </motion.div>
        ) : sortBy === "category" ? (
          /* Render Categories-grouped Sections */
          <div className="space-y-6 relative">
            <AnimatePresence mode="popLayout">
              {activeGroupCategories.map((groupCat) => (
                <motion.div
                  key={groupCat}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  {/* Category Section Header line */}
                  <div className="flex items-center justify-between border-b border-gray-150 pb-1.5 pt-2 select-none">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-green-50 text-[#006e1c] rounded-lg flex items-center justify-center border border-green-100">
                        <span className="material-symbols-outlined font-normal text-md">
                          {getCategoryIcon(groupCat)}
                        </span>
                      </div>
                      <h3 className="font-sans font-black text-xs text-slate-700 uppercase tracking-widest">
                        {groupCat}
                      </h3>
                    </div>
                    <span className="text-[10px] font-black font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg border border-slate-200">
                      {itemsByCategory[groupCat].length} item{itemsByCategory[groupCat].length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 min-[500px]:grid-cols-2 gap-3.5">
                    {itemsByCategory[groupCat].map((item) => {
                      const isExpiringSoon = item.status === "expiring";
                      const isExpired = item.status === "expired";
                      const daysLeft = Math.ceil((new Date(item.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

                      return (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="bg-white rounded-2xl border border-[#eae7e7] custom-shadow p-4 relative flex flex-col gap-3 group origin-center hover:border-emerald-200 transition-colors"
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex gap-2.5">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                isExpired ? "bg-red-50 text-red-600" : isExpiringSoon ? "bg-orange-50 text-orange-600" : "bg-green-50 text-green-600"
                              }`}>
                                <span className="material-symbols-outlined font-normal text-lg">
                                  {getCategoryIcon(item.category)}
                                </span>
                              </div>
                              <div>
                                <h4 className="font-sans font-bold text-xs text-[#1b1c1c]">{item.name}</h4>
                                <p className="text-[10px] text-gray-400 capitalize">{item.quantity} {item.unit}</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                isExpired 
                                  ? "bg-red-50 text-red-600" 
                                  : isExpiringSoon 
                                    ? "bg-orange-100 text-orange-700" 
                                    : "bg-green-50 text-[#006e1c]"
                              }`}>
                                {isExpired ? "Expired" : isExpiringSoon ? `${daysLeft} days` : "Fresh"}
                              </span>
                              
                              <button
                                onClick={() => {
                                  setItemToDelete({ id: item.id, name: item.name });
                                  setDeleteConfirmOpen(true);
                                }}
                                className="text-gray-300 hover:text-red-500 transition-colors p-1 rounded-lg cursor-pointer shrink-0"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                          {/* Usage Left indicator */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] font-semibold text-gray-400">
                              <span>Left:</span>
                              <span>{item.percentageLeft}%</span>
                            </div>
                            <div className="relative w-full h-1.5 bg-[#eae7e7]/60 rounded-full overflow-hidden">
                              <div
                                style={{ width: `${item.percentageLeft}%` }}
                                className={`h-full rounded-full transition-all duration-305 ${
                                  isExpired 
                                    ? "bg-red-500" 
                                    : item.percentageLeft < 30 
                                      ? "bg-orange-500" 
                                      : "bg-[#006e1c]"
                                }`}
                              />
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          /* Render Normal Flat list */
          <div className="space-y-4 relative">
            <AnimatePresence mode="popLayout">
              {filteredAndSortedItems.map((item) => {
                const isExpiringSoon = item.status === "expiring";
                const isExpired = item.status === "expired";
                const daysLeft = Math.ceil((new Date(item.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 25, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92, y: -15, transition: { duration: 0.18 } }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="bg-white rounded-2xl border border-[#eae7e7] custom-shadow p-4 relative flex flex-col gap-3 group origin-center"
                  >
                    {/* Header item fields */}
                    <div className="flex justify-between items-start">
                      <div className="flex gap-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                          isExpired ? "bg-red-50 text-red-600" : isExpiringSoon ? "bg-orange-50 text-orange-600" : "bg-green-50 text-green-600"
                        }`}>
                          <span className="material-symbols-outlined font-normal text-xl">
                            {getCategoryIcon(item.category)}
                          </span>
                        </div>
                        <div>
                          <h4 className="font-sans font-bold text-sm text-[#1b1c1c]">{item.name}</h4>
                          <p className="text-xs text-gray-400 capitalize">{item.category} • {item.quantity} {item.unit}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Status badge */}
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          isExpired 
                            ? "bg-red-50 text-red-600" 
                            : isExpiringSoon 
                              ? "bg-orange-100 text-orange-700" 
                              : "bg-green-50 text-[#006e1c]"
                        }`}>
                          {isExpired ? "Expired" : isExpiringSoon ? `${daysLeft} days` : "Fresh"}
                        </span>
                        
                        <button
                          onClick={() => {
                            setItemToDelete({ id: item.id, name: item.name });
                            setDeleteConfirmOpen(true);
                          }}
                          className="text-gray-300 hover:text-red-500 transition-colors p-1 rounded-lg cursor-pointer shrink-0"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Progress bar representing food consumption */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold text-gray-400">
                        <span>Usage / Quantity left:</span>
                        <span>{item.percentageLeft}%</span>
                      </div>
                      <div className="relative w-full h-2 bg-[#eae7e7] rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: "0%" }}
                          animate={{ width: `${item.percentageLeft}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className={`h-full rounded-full ${
                            isExpired 
                              ? "bg-red-500" 
                              : item.percentageLeft < 30 
                                ? "bg-orange-500" 
                                : "bg-[#006e1c]"
                          }`}
                        />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showVoiceSimulator && (
          <VoiceSimulatorModal
            onClose={() => setShowVoiceSimulator(false)}
            onSimulate={handleSimulatedPhrase}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteConfirmOpen && itemToDelete && (
          <DeleteConfirmModal
            isOpen={deleteConfirmOpen}
            onClose={() => {
              setDeleteConfirmOpen(false);
              setItemToDelete(null);
            }}
            onConfirm={() => {
              onDeleteItem(itemToDelete.id);
            }}
            itemName={itemToDelete.name}
            itemType="pantry"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
