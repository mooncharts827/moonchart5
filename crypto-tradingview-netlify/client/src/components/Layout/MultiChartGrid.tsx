import { useState } from 'react';
import { cn } from '@/lib/utils';
import TradingChart from '@/components/TradingChart';
import { Maximize2, X } from 'lucide-react';

export type GridConfig = 
  | '1x1' // Single chart
  | '2x1' // Two vertical
  | '1x2' // Two horizontal
  | '2x2' // Four grid
  | '3x2' // Six grid
  | '4x2'; // Eight grid

interface ChartState {
  id: string;
  symbol: string;
  interval: string;
  enabledIndicators?: Set<any>;
}

interface MultiChartGridProps {
  layout: GridConfig;
  activeChartId: string | null;
  charts: ChartState[];
  onChartClick: (id: string) => void;
  onChartClose: (id: string) => void;
}

export function MultiChartGrid({ 
  layout, 
  activeChartId, 
  charts, 
  onChartClick,
  onChartClose 
}: MultiChartGridProps) {
  
  const getGridClass = (config: GridConfig) => {
    switch (config) {
      case '1x1': return 'grid-cols-1 grid-rows-1';
      case '2x1': return 'grid-cols-2 grid-rows-1';
      case '1x2': return 'grid-cols-1 grid-rows-2';
      case '2x2': return 'grid-cols-2 grid-rows-2';
      case '3x2': return 'grid-cols-3 grid-rows-2';
      case '4x2': return 'grid-cols-4 grid-rows-2';
      default: return 'grid-cols-1 grid-rows-1';
    }
  };

  // Limit charts based on layout capacity
  const getCapacity = (config: GridConfig) => {
    switch (config) {
      case '1x1': return 1;
      case '2x1': return 2;
      case '1x2': return 2;
      case '2x2': return 4;
      case '3x2': return 6;
      case '4x2': return 8;
      default: return 1;
    }
  };

  const capacity = getCapacity(layout);
  const visibleCharts = charts.slice(0, capacity);

  return (
    <div className={cn("grid w-full h-full gap-1 bg-[#2a2e39]", getGridClass(layout))}>
      {visibleCharts.map((chart) => (
        <div 
          key={chart.id}
          onClick={() => onChartClick(chart.id)}
          className={cn(
            "relative bg-[#131722] border transition-colors",
            activeChartId === chart.id 
              ? "border-[#2962ff] z-10" 
              : "border-[#2a2e39] hover:border-[#363a45]"
          )}
        >
          {/* Chart Controls Overlay */}
          <div className="absolute top-2 right-2 z-20 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onChartClose(chart.id);
              }}
              className="p-1 hover:bg-[#2a2e39] rounded text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <TradingChart 
            symbol={chart.symbol} 
            interval={chart.interval}
            enabledIndicators={chart.enabledIndicators}
          />
        </div>
      ))}
      
      {/* Empty slots placeholders if needed */}
      {Array.from({ length: Math.max(0, capacity - visibleCharts.length) }).map((_, i) => (
        <div key={`empty-${i}`} className="bg-[#131722] border border-[#2a2e39] flex items-center justify-center text-slate-600">
          <span className="text-xs">Empty Slot</span>
        </div>
      ))}
    </div>
  );
}
