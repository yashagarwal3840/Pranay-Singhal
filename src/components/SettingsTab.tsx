import React, { useState } from "react";
import { 
  User, 
  Sliders, 
  Leaf, 
  Scale, 
  Users, 
  Bell, 
  Utensils, 
  Tag, 
  CloudRain, 
  Cloud,
  Download, 
  ShieldCheck, 
  FileText, 
  HelpCircle, 
  Headphones, 
  Star, 
  LogOut, 
  ChevronRight,
  Sparkles,
  RefreshCw,
  Eye,
  Settings
} from "lucide-react";
import { PantryItem } from "../types";

interface SettingsTabProps {
  expiringThreshold: number;
  onUpdateExpiringThreshold: (days: number) => void;
  ecoUnit: "kg" | "lbs";
  onUpdateEcoUnit: (unit: "kg" | "lbs") => void;
  audioNotifications: boolean;
  onUpdateAudioNotifications: (enabled: boolean) => void;
  onResetData: () => void;
  pantryItems: PantryItem[];
  onTriggerTestExpiration: (itemId: string, secondsFromNow: number) => void;
  currentUser: any;
  totalWastePrevented: number;
}

export default function SettingsTab({
  expiringThreshold,
  onUpdateExpiringThreshold,
  ecoUnit,
  onUpdateEcoUnit,
  audioNotifications,
  onUpdateAudioNotifications,
  onResetData,
  pantryItems,
  onTriggerTestExpiration,
  currentUser,
  totalWastePrevented
}: SettingsTabProps) {
  // Notification toggle states
  const [expiryAlerts, setExpiryAlerts] = useState(true);

  // Modal helper drawers
  const [activeModal, setActiveModal] = useState<string | null>(null);

  const handleLogOutMock = () => {
    const confirmLogout = window.confirm("Are you sure you want to log out?");
    if (confirmLogout) {
      alert("Successfully logged out (mock session cached offline)!");
    }
  };

  return (
    <div className="space-y-6 pb-20 select-none text-gray-800">
      
      {/* 1. Header Centered Settings */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
        <button 
          onClick={() => alert("Navigate back to Home tab!")}
          className="p-1 text-gray-400 hover:text-[#006e1c] transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined font-normal text-2xl">arrow_back</span>
        </button>
        <h2 className="font-sans font-black text-lg text-slate-800">Settings</h2>
        <div className="w-8 h-8" /> {/* Justifier spacing */}
      </div>

      {/* 2. Jane Doe Profile Card block */}
      <div 
        onClick={() => setActiveModal("profile")}
        className="bg-white rounded-3xl border border-gray-100 p-4.5 flex items-center justify-between custom-shadow cursor-pointer hover:border-emerald-100 transition-colors group"
      >
        <div className="flex items-center gap-3.5">
          {/* Sprout circular profile avatar from uploaded illustration */}
          <div className="w-16 h-16 rounded-full bg-[#f0faf1] border border-[#d2edd6] flex items-center justify-center relative shadow-xs overflow-hidden">
            {currentUser?.photoURL ? (
              <img src={currentUser.photoURL} alt="User Avatar" className="w-full h-full object-cover" />
            ) : (
              <svg viewBox="0 0 100 100" className="w-10 h-10 text-[#006e1c]">
                {/* Minimal green sprout badge illustration */}
                <path d="M50,85 C50,85 50,55 50,40 M50,45 C50,45 68,38 72,25 C72,25 56,22 50,40 M50,55 C50,55 32,48 28,35 C28,35 44,32 50,50" 
                  stroke="#006e1c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <circle cx="50" cy="20" r="4" fill="#a2e635" />
              </svg>
            )}
          </div>

          <div>
            <h3 className="font-sans font-black text-sm text-[#1b1c1c] group-hover:text-[#006e1c] transition-colors leading-tight">
              {currentUser?.displayName || "Jane Doe"}
            </h3>
            <span className="font-sans text-xs text-gray-400 block leading-relaxed">
              {currentUser?.email || "janedoe@email.com"}
            </span>
          </div>
        </div>

        <ChevronRight size={16} className="text-gray-300 group-hover:text-[#006e1c] group-hover:translate-x-0.5 transition-all" />
      </div>

      {/* 3. Settings Items categorized list conforming to Image 1 */}
      
      {/* Account Section */}
      <div className="space-y-2">
        <h4 className="text-[10px] uppercase font-black text-emerald-800 pl-1 tracking-widest leading-none">
          Account
        </h4>
        
        <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-55/60 overflow-hidden custom-shadow">
          {/* Profile Info */}
          <div onClick={() => setActiveModal("profile")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group">
            <div className="flex items-center gap-3 text-xs">
              <User size={16} className="text-gray-400 group-hover:text-[#006e1c]" />
              <span className="font-bold text-gray-650">Profile Information</span>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>

          {/* Preferences */}
          <div onClick={() => setActiveModal("preferences")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group">
            <div className="flex items-center gap-3 text-xs">
              <Sliders size={16} className="text-gray-400 group-hover:text-[#006e1c]" />
              <span className="font-bold text-gray-650">Preferences</span>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>

          {/* Dietary Preferences */}
          <div onClick={() => setActiveModal("dietary")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group">
            <div className="flex items-center gap-3 text-xs">
              <Leaf size={16} className="text-gray-400 group-hover:text-[#006e1c]" />
              <span className="font-bold text-gray-650">Dietary Preferences</span>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>

          {/* Units & Measurements */}
          <div onClick={() => setActiveModal("units")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group">
            <div className="flex items-center gap-3 text-xs">
              <Scale size={16} className="text-gray-400 group-hover:text-[#006e1c]" />
              <span className="font-bold text-gray-650">Units & Measurements</span>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>

          {/* Manage Household */}
          <div onClick={() => setActiveModal("household")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group">
            <div className="flex items-center gap-3 text-xs">
              <Users size={16} className="text-gray-400 group-hover:text-[#006e1c]" />
              <span className="font-bold text-gray-650">Manage Household</span>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>
        </div>
      </div>

      {/* Notifications Section with toggle switches */}
      <div className="space-y-2">
        <h4 className="text-[10px] uppercase font-black text-emerald-800 pl-1 tracking-widest leading-none">
          Notifications
        </h4>

        <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-55/60 overflow-hidden custom-shadow">
          {/* Expiry Alerts Toggle */}
          <div className="flex items-center justify-between p-3.5 text-xs">
            <div className="flex items-center gap-3">
              <Bell size={16} className="text-gray-400 shrink-0" />
              <div>
                <span className="font-bold text-gray-650 block">Expiry Alerts</span>
                <span className="text-[10px] text-gray-400 leading-none block mt-0.5">Get notified before items expire</span>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer select-none shrink-0">
              <input 
                type="checkbox"
                checked={expiryAlerts}
                onChange={(e) => {
                  setExpiryAlerts(e.target.checked);
                  onUpdateAudioNotifications(e.target.checked);
                }}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#006e1c]" />
            </label>
          </div>
        </div>
      </div>

      {/* Data & Privacy Section */}
      <div className="space-y-2">
        <h4 className="text-[10px] uppercase font-black text-emerald-800 pl-1 tracking-widest leading-none">
          Data & Privacy
        </h4>

        <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-55/60 overflow-hidden custom-shadow">
          
          {/* Data Backup */}
          <div onClick={() => setActiveModal("backup")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group text-xs">
            <div className="flex items-center gap-3">
              <Cloud size={16} className="text-gray-400 group-hover:text-[#006e1c] shrink-0" />
              <div>
                <span className="font-bold text-gray-650 block">Data Backup</span>
                <span className="text-[10px] text-gray-400 leading-none block mt-0.5">Last backup: Today, 10:30 AM</span>
              </div>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>

          {/* Export Data */}
          <div onClick={() => setActiveModal("export")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group text-xs">
            <div className="flex items-center gap-3">
              <Download size={16} className="text-gray-400 group-hover:text-[#006e1c] shrink-0" />
              <div>
                <span className="font-bold text-gray-650 block">Export Data</span>
                <span className="text-[10px] text-gray-400 leading-none block mt-0.5">Download your pantry database</span>
              </div>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>

          {/* Privacy Policy */}
          <div onClick={() => setActiveModal("privacy")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group text-xs">
            <div className="flex items-center gap-3">
              <ShieldCheck size={16} className="text-gray-400 group-hover:text-[#006e1c] shrink-0" />
              <span className="font-bold text-gray-650">Privacy Policy</span>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>

          {/* Terms of Service */}
          <div onClick={() => setActiveModal("terms")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group text-xs">
            <div className="flex items-center gap-3">
              <FileText size={16} className="text-gray-400 group-hover:text-[#006e1c] shrink-0" />
              <span className="font-bold text-gray-650">Terms of Service</span>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>

          {/* Reset App Database */}
          <div onClick={() => {
            const confirmReset = window.confirm("Are you sure you want to restore default demo data? All custom entries will be deleted.");
            if (confirmReset) {
              onResetData();
              alert("Pantry database reset successfully!");
            }
          }} className="flex items-center justify-between p-3.5 hover:bg-red-50/30 transition-colors cursor-pointer group text-xs text-red-650">
            <div className="flex items-center gap-3">
              <RefreshCw size={16} className="text-red-400 group-hover:text-red-650 shrink-0" />
              <span className="font-bold">Reset App Database</span>
            </div>
            <ChevronRight size={14} className="text-red-350 group-hover:text-red-600" />
          </div>

        </div>
      </div>

      {/* Support Section */}
      <div className="space-y-2">
        <h4 className="text-[10px] uppercase font-black text-emerald-800 pl-1 tracking-widest leading-none">
          Support
        </h4>

        <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-55/60 overflow-hidden custom-shadow">
          {/* Help Center */}
          <div onClick={() => setActiveModal("help")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group text-xs">
            <div className="flex items-center gap-3">
              <HelpCircle size={16} className="text-gray-400 group-hover:text-[#006e1c] shrink-0" />
              <span className="font-bold text-gray-650">Help Center</span>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>

          {/* Contact Us */}
          <div onClick={() => setActiveModal("contact")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group text-xs">
            <div className="flex items-center gap-3">
              <Headphones size={16} className="text-gray-400 group-hover:text-[#006e1c] shrink-0" />
              <span className="font-bold text-gray-650">Contact Us</span>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>

          {/* Rate AI Pantry */}
          <div onClick={() => setActiveModal("rate")} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors cursor-pointer group text-xs">
            <div className="flex items-center gap-3">
              <Star size={16} className="text-gray-400 group-hover:text-[#006e1c] shrink-0" />
              <span className="font-bold text-gray-650">Rate AI Pantry</span>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-[#006e1c]" />
          </div>
        </div>
      </div>

      {/* 4. Log Out red button conforming to Image 1 layout */}
      <button
        onClick={handleLogOutMock}
        className="w-full py-3.5 border border-red-200 hover:bg-red-50/40 text-red-600 rounded-2xl flex items-center justify-center gap-2 font-bold transition-all text-xs active:scale-[0.98] custom-shadow bg-white pointer-events-auto"
      >
        <LogOut size={14} />
        <span>Log Out</span>
      </button>

      {/* 5. Version representation footer */}
      <div className="text-center pt-2">
        <span className="text-[10.5px] font-bold text-gray-400 font-sans tracking-wide">
          App version 1.0.0
        </span>
      </div>

      {/* Helper Dialogs portals matching settings clicks */}
      {activeModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-5">
          <div className="bg-white rounded-3xl p-5 max-w-[400px] w-full border border-gray-100 shadow-2xl space-y-4 text-[#1b1c1c] relative">
            <button 
              onClick={() => setActiveModal(null)}
              className="absolute right-4 top-4 p-1 text-gray-400 hover:text-red-500 transition-colors"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>

            <div className="flex items-center gap-2 border-b pb-2 capitalize">
              <span className="material-symbols-outlined text-[#006e1c] text-2xl">
                {activeModal === "privacy" ? "shield" : activeModal === "terms" ? "gavel" : "verified_user"}
              </span>
              <h3 className="font-sans font-black text-sm text-[#181a18]">
                {activeModal === "privacy" ? "Privacy Policy" : activeModal === "terms" ? "Terms of Service" : `${activeModal} Console`}
              </h3>
            </div>

            {activeModal === "privacy" ? (
              <div className="space-y-3">
                <div className="max-h-[220px] overflow-y-auto text-xs text-gray-500 space-y-2.5 pr-1 font-medium leading-relaxed">
                  <p><strong>Last Updated: May 2026</strong></p>
                  <p>At Smart Pantry, your privacy is our absolute priority. This policy outlines how we handle and safeguard your information:</p>
                  <p><strong>1. Data Storage:</strong> All pantry ingredients, shopping list checkouts, and budget targets are stored locally in your browser cache or secured in Cloud Firestore via Firebase Authentication when synced.</p>
                  <p><strong>2. Camera & OCR Scan Data:</strong> Images used for receipt scanning or smart barcodes are processed purely for parsing metadata. We never store, distribute, or share these image files.</p>
                  <p><strong>3. Third-Party Sharing:</strong> We do not include any trackers or advertisements inside our ecosystem. We never monetize or sell your dietary habits or financial logs.</p>
                  <p><strong>4. Erase & Access:</strong> You hold full ownership of your data files. You can erase all databases instantly using the <em>Reset App Database</em> button in Settings.</p>
                </div>
              </div>
            ) : activeModal === "terms" ? (
              <div className="space-y-3">
                <div className="max-h-[220px] overflow-y-auto text-xs text-gray-500 space-y-2.5 pr-1 font-medium leading-relaxed">
                  <p><strong>Last Updated: May 2026</strong></p>
                  <p>By operating the Smart Pantry application, you agree to these simplified, reasonable Terms of Service:</p>
                  <p><strong>1. Safety Disclaimer:</strong> This app acts as a visual advisory tool to track food expiration dates. You must inspect ingredients physically. Never eat food that smells, looks, or tastes spoiled, even if marked as "fresh" inside the interface.</p>
                  <p><strong>2. Intended Use:</strong> Smart Pantry is provided for single-household educational and organization purposes. We are not liable for health issues arising from food preparation or consumption.</p>
                  <p><strong>3. Financial Logs:</strong> Budget analysis and spending trends are estimated from input parameters. Real-world purchase receipt rates may vary by location, taxes, or currency.</p>
                  <p><strong>4. Service Updates:</strong> We represent a persistent offline application with optional real-time cloud backup, provided as-is without warranties.</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                This settings parameter represents a mock configuration node which updates in memory. Adjust the values securely or hook with active Cloud Firestore keys underneath settings scripts block!
              </p>
            )}

            {activeModal === "units" && (
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-gray-400">Select standard weight units:</span>
                <div className="flex gap-2">
                  <button 
                    onClick={() => { onUpdateEcoUnit("kg"); setActiveModal(null); }}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border ${ecoUnit === "kg" ? "border-[#006e1c] text-[#006e1c] bg-[#006e1c]/5" : "text-gray-500 hover:bg-slate-55"}`}
                  >
                    Metrics (kg)
                  </button>
                  <button 
                    onClick={() => { onUpdateEcoUnit("lbs"); setActiveModal(null); }}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border ${ecoUnit === "lbs" ? "border-[#006e1c] text-[#006e1c] bg-[#006e1c]/5" : "text-gray-500 hover:bg-slate-55"}`}
                  >
                    Imperial (lbs)
                  </button>
                </div>
              </div>
            )}

            {activeModal === "preferences" && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 block uppercase">Expiring Threshold Alert Limit: {expiringThreshold} days</span>
                  <input 
                    type="range"
                    min="1"
                    max="10"
                    value={expiringThreshold}
                    onChange={(e) => onUpdateExpiringThreshold(parseInt(e.target.value))}
                    className="w-full accent-[#006e1c]"
                  />
                </div>
                <button 
                  onClick={() => setActiveModal(null)}
                  className="w-full bg-[#006e1c] text-white py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Apply Change
                </button>
              </div>
            )}

            {activeModal !== "preferences" && activeModal !== "units" && (
              <button
                onClick={() => setActiveModal(null)}
                className="w-full bg-[#006e1c] text-white py-2 font-bold rounded-xl text-center text-xs active:scale-95 transition-all cursor-pointer"
              >
                Close Settings Drawer
              </button>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
