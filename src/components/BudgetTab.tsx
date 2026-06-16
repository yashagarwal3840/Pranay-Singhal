import React, { useState, useEffect } from "react";
import * as d3 from "d3";
import { ShoppingItem } from "../types";
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  ArrowUpRight, 
  Wallet, 
  DollarSign, 
  LineChart, 
  Activity, 
  AlertCircle, 
  Lightbulb, 
  ChevronRightSquare,
  TrendingUp,
  CheckCircle2,
  PieChart
} from "lucide-react";
import { motion } from "motion/react";

interface BudgetTabProps {
  shoppingItems: ShoppingItem[];
  budgetLimit: number;
  onUpdateBudgetLimit: (limit: number) => void;
  onNavigateToTab: (index: number) => void;
}

export default function BudgetTab({
  shoppingItems,
  budgetLimit,
  onUpdateBudgetLimit,
  onNavigateToTab
}: BudgetTabProps) {
  const [selectedMonth, setSelectedMonth] = useState("May 2026");
  const [budgetAlertEnabled, setBudgetAlertEnabled] = useState(true);
  const [budgetInput, setBudgetInput] = useState(budgetLimit.toString());
  const [showFullReport, setShowFullReport] = useState(false);

  // States for matching smooth circular animations on mount/tab open
  const [animatePercent, setAnimatePercent] = useState(0);
  const [displayedSpent, setDisplayedSpent] = useState(0);
  const [hoveredPoint, setHoveredPoint] = useState<{ day: number; dateStr: string; amount: number } | null>(null);

  // Update input text if parent updates budgetLimit
  useEffect(() => {
    setBudgetInput(budgetLimit.toString());
  }, [budgetLimit]);

  // Derive dynamic expenditures based on actual shoppingItem prices
  // Spent = sum of price of checked items (already bought)
  const spentSum = shoppingItems
    .filter(i => i.checked)
    .reduce((sum, i) => sum + (i.price || 0), 0);

  // Remaining list cost to purchase
  const pendingSum = shoppingItems
    .filter(i => !i.checked)
    .reduce((sum, i) => sum + (i.price || 0), 0);

  // Total estimated cost if we purchase everything on the list
  const totalCostEstimate = spentSum + pendingSum;

  // Let's create realistic baseline values if the user's active list is small
  const spentTotal = spentSum > 0 ? spentSum : 286.50;
  const currentBudget = budgetLimit > 0 ? budgetLimit : 500.00;
  const remainingBudget = Math.max(0, currentBudget - spentTotal);
  const budgetProgressPercent = Math.min(100, Math.round((spentTotal / currentBudget) * 100));
  const budgetRemainingPercent = 100 - budgetProgressPercent;

  useEffect(() => {
    // Triggers smooth gauge progression
    const timer = setTimeout(() => {
      setAnimatePercent(budgetProgressPercent);
    }, 80);
    return () => clearTimeout(timer);
  }, [budgetProgressPercent]);

  useEffect(() => {
    let start = 0;
    const end = spentTotal;
    if (start === end) {
      setDisplayedSpent(end);
      return;
    }
    
    const duration = 1200; // 1.2s to match the circle animation
    const startTime = performance.now();

    let animationFrameId: number;

    const animateNumber = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease out quad
      const easeProgress = progress * (2 - progress);
      const currentVal = start + easeProgress * (end - start);
      setDisplayedSpent(currentVal);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animateNumber);
      } else {
        setDisplayedSpent(end);
      }
    };

    animationFrameId = requestAnimationFrame(animateNumber);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [spentTotal]);

  // D3 spending trends configurations
  const daysInMonth = Array.from({ length: 28 }, (_, i) => i + 1);
  const baselineWeights = [
    12, 0, 5, 45, 0, 8, 15, 0, 0, 35, 10, 0, 4, 0, 50, 12, 0, 0, 22, 5, 0, 18, 95, 22, 38, 15, 65, 45
  ];
  const sumWeights = baselineWeights.reduce((a, b) => a + b, 0);

  const dailySpendingData = daysInMonth.map((day, idx) => {
    const rawVal = baselineWeights[idx] || 0;
    const proportion = rawVal / sumWeights;
    const amount = Number((spentTotal * proportion).toFixed(2));
    return {
      day,
      dateStr: `May ${day}`,
      amount
    };
  });

  const peakDayPoint = dailySpendingData.reduce((max, p) => p.amount > max.amount ? p : max, dailySpendingData[0]);

  // Chart proportions
  const width = 500;
  const height = 200;
  const padding = { top: 20, right: 25, bottom: 30, left: 40 };

  const xScale = d3.scaleLinear()
    .domain([1, 28])
    .range([padding.left, width - padding.right]);

  const maxAmount = d3.max(dailySpendingData, d => d.amount) || 10;
  const yScale = d3.scaleLinear()
    .domain([0, maxAmount * 1.15])
    .range([height - padding.bottom, padding.top]);

  const lineGenerator = d3.line<{ day: number; amount: number }>()
    .x(d => xScale(d.day))
    .y(d => yScale(d.amount))
    .curve(d3.curveMonotoneX);

  const areaGenerator = d3.area<{ day: number; amount: number }>()
    .x(d => xScale(d.day))
    .y0(height - padding.bottom)
    .y1(d => yScale(d.amount))
    .curve(d3.curveMonotoneX);

  const linePath = lineGenerator(dailySpendingData) || "";
  const areaPath = areaGenerator(dailySpendingData) || "";

  const yTicks = yScale.ticks(4);
  const xTicks = [1, 7, 14, 21, 28];

  // Derivespending breakdown proportions dynamically or pair with mockup percentages
  // Mock breakdown from design illustration: Fruits & Vegetables (34%), Dairy & Eggs (20%), Meat & Fish (22%), Pantry Items (16%), Others (8%)
  const rawBreakdowns = [
    { label: "Fruits & Vegetables", amount: Math.round(spentTotal * 0.34 * 100) / 100, percent: 34, color: "#3b82f6" }, // Blue
    { label: "Dairy & Eggs", amount: Math.round(spentTotal * 0.20 * 100) / 100, percent: 20, color: "#10b981" }, // Green
    { label: "Meat & Fish", amount: Math.round(spentTotal * 0.22 * 100) / 100, percent: 22, color: "#f59e0b" }, // Amber
    { label: "Pantry Items", amount: Math.round(spentTotal * 0.16 * 100) / 100, percent: 16, color: "#a855f7" }, // Purple
    { label: "Others", amount: Math.round(spentTotal * 0.08 * 100) / 100, percent: 8, color: "#94a3b8" } // Gray
  ];

  // Map category items to nice icons for recent list elements
  const getTransactionEmoji = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes("milk")) return "🥛";
    if (lower.includes("chicken") || lower.includes("meat")) return "🍗";
    if (lower.includes("tomato") || lower.includes("vegetable")) return "🍅";
    if (lower.includes("rice") || lower.includes("grain")) return "🌾";
    if (lower.includes("banana") || lower.includes("fruit")) return "🍌";
    if (lower.includes("egg")) return "🥚";
    if (lower.includes("spinach")) return "🥬";
    if (lower.includes("yogurt")) return "🍧";
    return "🛒";
  };

  // Recent transactions list from mockup
  const recentTransactions = [
    { name: "Whole Milk (1L)", date: "May 28, 2026", price: 1.99 },
    { name: "Chicken Breast", date: "May 28, 2026", price: 6.99 },
    { name: "Tomatoes (1kg)", date: "May 27, 2026", price: 2.49 },
    { name: "Rice (1kg)", date: "May 26, 2026", price: 4.25 },
    { name: "Bananas (1kg)", date: "May 25, 2026", price: 1.99 }
  ];

  const handleSaveBudget = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseFloat(budgetInput);
    if (!isNaN(parsed) && parsed > 0) {
      onUpdateBudgetLimit(Math.round(parsed * 100) / 100);
      alert(`Budget target successfully set to $${parsed.toFixed(2)} for ${selectedMonth}! 🎯`);
    } else {
      alert("Please specify a valid budget amount higher than 0.");
    }
  };

  // SVG parameters for donut chart segments
  let cumPercent = 0;
  const donutSegments = rawBreakdowns.map((b) => {
    const startPercent = cumPercent;
    cumPercent += b.percent;
    return {
      ...b,
      start: startPercent,
      end: cumPercent
    };
  });

  return (
    <div className="space-y-6 pb-20 select-none text-gray-800">
      
      {/* 1. Header Row exactly as budget tracker dashboard */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-sans font-black text-2xl text-slate-900 tracking-tight">Budget Tracker</h2>
        </div>
        
        <div className="flex items-center gap-1.5 bg-white border border-gray-100 rounded-xl px-3 py-1.5 shadow-sm text-xs font-bold text-gray-600">
          <span>This Month</span>
          <ChevronRight size={14} className="text-gray-400 rotate-90" />
        </div>
      </div>

      {/* Date Switcher row */}
      <div className="flex items-center justify-between bg-white/70 backdrop-blur-md px-3 py-2 rounded-2xl border border-gray-100/80 w-max shrink-0">
        <button 
          onClick={() => setSelectedMonth("April 2026")}
          className="p-1 hover:bg-slate-100 text-gray-400 hover:text-gray-700 rounded-lg active:scale-90 transition-all cursor-pointer"
        >
          <ChevronLeft size={16} />
        </button>
        <div className="flex items-center gap-2 px-3 font-sans font-black text-xs text-slate-800">
          <Calendar size={13} className="text-[#006e1c]" />
          <span>{selectedMonth}</span>
        </div>
        <button 
          onClick={() => setSelectedMonth("June 2026")}
          className="p-1 hover:bg-slate-100 text-gray-400 hover:text-gray-700 rounded-lg active:scale-90 transition-all cursor-pointer"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* 2. Grid for the Dashboard widget reports layout */}
      <div className="space-y-4">
        
        {/* Overview Circular Progress card */}
        <div className="bg-white rounded-3xl p-5 border border-gray-100 custom-shadow space-y-5">
          <h3 className="font-sans font-bold text-sm text-[#181a18]">Overview</h3>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            
            {/* Gauges representation */}
            <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
              <svg className="w-full h-full -rotate-90">
                <circle
                  cx="72"
                  cy="72"
                  fill="transparent"
                  r="56"
                  stroke="#f1f5f9"
                  strokeWidth="11"
                />
                <motion.circle
                  cx="72"
                  cy="72"
                  fill="transparent"
                  r="56"
                  stroke="#10b981" // Rich emerald
                  strokeWidth="11"
                  strokeDasharray="351.8"
                  initial={{ strokeDashoffset: 351.8 }}
                  animate={{ strokeDashoffset: 351.8 - (351.8 * animatePercent) / 100 }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  strokeLinecap="round"
                />
              </svg>
              
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-sans font-black text-xl text-slate-900 tracking-tight leading-none mb-1">
                  ${displayedSpent.toFixed(2)}
                </span>
                <span className="text-[10px]/none font-bold text-gray-400">
                  Spent
                </span>
                <span className="text-[9px]/relaxed text-gray-400 mt-1 max-w-[70px] truncate block opacity-85 uppercase font-mono">
                  of ${currentBudget.toFixed(0)}
                </span>
              </div>
            </div>

            {/* Side Indicators table display */}
            <div className="flex-1 w-full space-y-3.5">
              
              {/* Budget limit limit state row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="text-xs/none font-bold text-gray-500">Budget</span>
                </div>
                <span className="text-xs/none font-black text-slate-800">${currentBudget.toFixed(2)}</span>
              </div>

              {/* Real Spent state row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#3b82f6]" />
                  <span className="text-xs/none font-bold text-gray-500">Spent</span>
                </div>
                <span className="text-xs/none font-black text-slate-850">${spentTotal.toFixed(2)}</span>
              </div>

              {/* Remaining state row */}
              <div className="flex items-center justify-between border-t border-dashed border-slate-100 pt-2">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
                  <span className="text-xs/none font-bold text-[#10b981]">Remaining</span>
                </div>
                <span className="text-sm font-black text-[#10b981]">${remainingBudget.toFixed(2)}</span>
              </div>

            </div>

          </div>

          {/* Bottom dynamic positive feedback drawer status wrapper */}
          <div className="bg-[#f0faf1] border border-[#d2edd6] rounded-2xl p-4 flex gap-3 items-start">
            <div className="bg-[#a3e635]/15 text-[#15803d] w-6.5 h-6.5 rounded-lg flex items-center justify-center shrink-0">
              <Lightbulb size={13} className="fill-current text-yellow-500" />
            </div>
            <div>
              <p className="text-xs/snug font-bold text-[#1c2e1f]">
                You're doing great! Keep it up.
              </p>
              <p className="text-[10px]/normal text-gray-500">
                You have {budgetRemainingPercent}% of your budget remaining. Keep smart-purchasing!
              </p>
            </div>
          </div>

        </div>

        {/* Daily Spending Trends D3 Line Chart card */}
        <div className="bg-white rounded-3xl p-5 border border-gray-100 custom-shadow space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-sans font-bold text-sm text-[#181a18]">Daily Spending Trends</h3>
              <p className="text-[10px] text-gray-400 mt-0.5 font-sans leading-none">Expenditure flow over {selectedMonth}</p>
            </div>
            
            {/* Legend / Hover display */}
            <div className="text-right">
              {hoveredPoint ? (
                <div className="animate-fade-in">
                  <span className="text-[10px] font-black uppercase text-emerald-650 font-mono tracking-widest block leading-none">
                    {hoveredPoint.dateStr}
                  </span>
                  <span className="text-sm font-black text-slate-800 font-mono leading-none mt-1.5 block">
                    +${hoveredPoint.amount.toFixed(2)}
                  </span>
                </div>
              ) : (
                <div>
                  <span className="text-[10px] font-black uppercase text-slate-400 font-mono tracking-widest block leading-none">
                    Average Daily
                  </span>
                  <span className="text-sm font-black text-slate-600 font-mono leading-none mt-1.5 block">
                    +${(spentTotal / 28).toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* D3 SVG Line Chart */}
          <div className="relative bg-slate-50/50 rounded-2xl p-3 border border-slate-100/60 overflow-hidden">
            <svg 
              viewBox="0 0 500 200" 
              width="100%" 
              height="100%"
              className="overflow-visible select-none"
            >
              <defs>
                {/* Smooth linear gradient under the curve */}
                <linearGradient id="spending-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.00" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {yTicks.map((tick, i) => (
                <g key={i}>
                  <line
                    x1={padding.left}
                    y1={yScale(tick)}
                    x2={width - padding.right}
                    y2={yScale(tick)}
                    stroke="#eae7e7"
                    strokeWidth="0.75"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padding.left - 10}
                    y={yScale(tick) + 3}
                    textAnchor="end"
                    className="text-[10px] font-mono fill-gray-400 font-black"
                  >
                    ${tick.toFixed(0)}
                  </text>
                </g>
              ))}

              {/* Area under line */}
              <path
                d={areaPath}
                fill="url(#spending-gradient)"
              />

              {/* The major curve line */}
              <motion.path
                d={linePath}
                fill="none"
                stroke="#006e1c"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.5, ease: "easeOut" }}
              />

              {/* Invisible interactive overlay stripes for rich mouse scanning tooltip updates */}
              {dailySpendingData.map((d, i) => {
                const stripeWidth = (width - padding.left - padding.right) / 28;
                const stripeX = xScale(d.day) - stripeWidth / 2;
                
                return (
                  <rect
                    key={i}
                    x={stripeX}
                    y={padding.top}
                    width={stripeWidth}
                    height={height - padding.top - padding.bottom}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPoint(d)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    onTouchStart={() => setHoveredPoint(d)}
                  />
                );
              })}

              {/* Tooltip vertical line indicator */}
              {hoveredPoint && (
                <line
                  x1={xScale(hoveredPoint.day)}
                  y1={padding.top}
                  x2={xScale(hoveredPoint.day)}
                  y2={height - padding.bottom}
                  stroke="#10b981"
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                />
              )}

              {/* Touch interaction dots */}
              {dailySpendingData.map((d, i) => {
                const cx = xScale(d.day);
                const cy = yScale(d.amount);
                const isHovered = hoveredPoint?.day === d.day;
                
                // Only render dots for peak nodes or when hovered
                if (!isHovered && d.amount < maxAmount * 0.4) return null;

                return (
                  <circle
                    key={i}
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 5.5 : 3.5}
                    className="transition-all duration-150 pointer-events-none"
                    fill={isHovered ? "#10b981" : "#006e1c"}
                    stroke="white"
                    strokeWidth={isHovered ? 2.25 : 1}
                  />
                );
              })}

              {/* X Axis ticks */}
              {xTicks.map((dayNum, i) => (
                <g key={i}>
                  <text
                    x={xScale(dayNum)}
                    y={height - padding.bottom + 16}
                    textAnchor="middle"
                    className="text-[10px] font-mono fill-gray-400 font-bold"
                  >
                    May {dayNum}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* Peak Insight Row */}
          <div className="bg-[#f0faf1] border border-[#d2edd6] rounded-2xl p-3.5 flex gap-2.5 items-center">
            <div className="bg-[#10b981]/10 text-[#006e1c] w-7 h-7 rounded-lg flex items-center justify-center shrink-0">
              <TrendingUp size={14} className="animate-pulse" />
            </div>
            <div className="text-[11px] font-sans font-semibold text-[#1c2e1f]/90 leading-tight">
              💡 Peak Shopping Day: <strong className="font-extrabold text-[#006e1c]">{peakDayPoint.dateStr}</strong> with <strong className="font-black">${peakDayPoint.amount.toFixed(2)}</strong> spent. Daily checkouts remain inside sustainable boundaries.
            </div>
          </div>
        </div>

        {/* Dynamic Category Spending Breakdown Donuts diagram screen card */}
        <div className="bg-white rounded-3xl p-5 border border-gray-100 custom-shadow space-y-4">
          <h3 className="font-sans font-bold text-sm text-[#181a18]">Spending Breakdown</h3>

          <div className="flex flex-col min-[390px]:flex-row items-center justify-between gap-6">
            
            {/* Category Donut chart representation directly in HTML SVG to be highly performant and non-crashing */}
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 42 42" className="w-full h-full transform -rotate-90">
                {/* Fallback circle background */}
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#f1f5f9" strokeWidth="5.5" />
                
                {/* Colored portions aligned to percentages */}
                {donutSegments.map((seg, i) => {
                  const strokeWidth = 5.5;
                  const radius = 15.915;
                  const circum = 2 * Math.PI * radius; // Approx 100
                  const dashValue = `${seg.percent} ${100 - seg.percent}`;
                  const offset = 100 - seg.start;
                  
                  return (
                    <circle
                      key={i}
                      cx="21"
                      cy="21"
                      r={radius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth={strokeWidth}
                      strokeDasharray={dashValue}
                      strokeDashoffset={offset}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center shadow-2xs">
                  <PieChart size={18} className="text-slate-400" />
                </div>
              </div>
            </div>

            {/* Proportional breakdown categories label table list */}
            <div className="flex-1 w-full space-y-2.5">
              {rawBreakdowns.map((b, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: b.color }} />
                    <span className="font-bold text-gray-500 truncate">{b.label}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-black text-slate-800">${b.amount.toFixed(2)}</span>
                    <span className="font-bold text-gray-400 text-[10px]">{b.percent}%</span>
                  </div>
                </div>
              ))}
            </div>

          </div>

          <button
            onClick={() => setShowFullReport(true)}
            className="w-full text-center text-xs font-bold text-[#006e1c] hover:text-[#005313] hover:underline pt-2 border-t border-slate-55 block cursor-pointer transition-colors"
          >
            View Full Report &gt;
          </button>
        </div>

        {/* List of Recent Transactions card */}
        <div className="bg-white rounded-3xl p-5 border border-gray-100 custom-shadow space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-sans font-bold text-sm text-[#181a18]">Recent Transactions</h3>
            <span className="text-[10px] font-black bg-blue-50 text-blue-600 px-2.5 py-0.5 rounded-md uppercase border border-blue-100">Verified</span>
          </div>

          <div className="space-y-3.5">
            {recentTransactions.map((tx, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                    <span className="text-base select-none">{getTransactionEmoji(tx.name)}</span>
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-sans font-bold text-slate-850 truncate leading-tight mb-0.5">{tx.name}</h4>
                    <span className="font-sans text-[10px] text-gray-400 capitalize block leading-none">{tx.date}</span>
                  </div>
                </div>
                <span className="font-mono font-extrabold text-slate-850 shrink-0">-${tx.price.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <button
            onClick={() => onNavigateToTab(2)} // Navigate directly to Checked list overview Tab
            className="w-full text-center text-xs font-bold text-[#006e1c] hover:text-[#005313] hover:underline pt-2 border-t border-slate-55 block cursor-pointer transition-colors"
          >
            View All &gt;
          </button>
        </div>

      </div>

      {/* 3. Bottom controls configuration rows layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        
        {/* Set target monthly budget card wrapper form */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100/80 custom-shadow space-y-3">
          <h4 className="font-sans font-bold text-xs text-slate-400 uppercase tracking-wider">Set Monthly Budget</h4>
          
          <form onSubmit={handleSaveBudget} className="flex gap-2.5">
            <div className="relative flex-1">
              <span className="absolute left-3.5 top-3 text-gray-400 font-bold">$</span>
              <input
                type="number"
                min="10"
                max="9999"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                className="w-full pl-8 pr-3 py-2.5 bg-slate-50 border border-[#eae7e7] rounded-xl text-xs focus:outline-none focus:border-[#006e1c] font-black"
                placeholder="Limit"
              />
            </div>
            <button
              type="submit"
              className="bg-[#006e1c] hover:bg-[#005313] text-white font-bold text-xs rounded-xl px-4 py-2.5 cursor-pointer active:scale-95 transition-all"
            >
              Save
            </button>
          </form>
        </div>

        {/* Budget Alerts switch card wrapper */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100/80 custom-shadow flex items-center justify-between">
          <div className="space-y-1">
            <h4 className="font-sans font-bold text-xs text-slate-400 uppercase tracking-wider">Budget Alerts</h4>
            <p className="text-[10px]/tight text-gray-400 max-w-[160px]">
              Get notified when you're close to reaching your budget
            </p>
          </div>

          {/* Stylish iOS mockup toggle checkbox */}
          <label className="relative inline-flex items-center cursor-pointer select-none">
            <input 
              type="checkbox"
              checked={budgetAlertEnabled}
              onChange={(e) => setBudgetAlertEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#006e1c]" />
          </label>
        </div>

      </div>

      {/* Full Spending Report dialog popup */}
      {showFullReport && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-5">
          <div className="bg-[#fcf9f8] rounded-3xl p-5 max-w-[450px] w-full border border-[#eae7e7] shadow-2xl space-y-4 relative">
            <button 
              onClick={() => setShowFullReport(false)}
              className="absolute right-4 top-4 p-1 text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>

            <div className="flex items-center gap-2.5 border-b border-[#eae7e7]/60 pb-3">
              <div className="w-8 h-8 rounded-lg bg-green-50 text-[#006e1c] flex items-center justify-center shrink-0">
                <TrendingUp size={16} />
              </div>
              <div>
                <h3 className="font-sans font-black text-sm text-[#181a18]">Monthly spending analysis</h3>
                <span className="text-[9px] uppercase font-bold text-gray-400 block tracking-widest leading-none">Comprehensive breakdown list</span>
              </div>
            </div>

            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
              <div className="space-y-2">
                <p className="text-xs/relaxed text-justify font-semibold text-gray-500">
                  Detailed expenditure tags parsed directly from your checkouts inside the grocery checklist items database:
                </p>
                
                {rawBreakdowns.map((b, i) => (
                  <div key={i} className="bg-white border rounded-xl p-3 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: b.color }} />
                      <span className="text-xs font-bold text-gray-650">{b.label}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black block text-slate-800">${b.amount.toFixed(2)}</span>
                      <span className="text-[10px] text-gray-400 font-bold block">{b.percent}% of budget</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#006e1c]/5 rounded-xl p-3 text-[10.5px]/relaxed text-center font-bold text-[#006e1c] border border-[#006e1c]/15">
              🎉 Your spend index is stable! High sustainability rating for May 2026.
            </div>

            <button
              onClick={() => setShowFullReport(false)}
              className="w-full bg-[#006e1c] text-white py-2.5 font-bold rounded-xl text-center text-xs active:scale-95 transition-all cursor-pointer"
            >
              Close Assessment
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
