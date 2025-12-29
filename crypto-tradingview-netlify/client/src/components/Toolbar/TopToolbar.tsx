import { Button } from '@/components/ui/button';
import { IndicatorsMenu } from '@/components/IndicatorsMenu';
import { 
  LayoutGrid, Settings, Camera, Search, 
  ChevronDown, Plus, BarChart2 
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GridConfig } from '@/components/Layout/MultiChartGrid';
import { IndicatorType } from '@/hooks/useIndicators';

interface TopToolbarProps {
  symbol: string;
  interval: string;
  onIntervalChange: (interval: string) => void;
  currentLayout: GridConfig;
  onLayoutChange: (layout: GridConfig) => void;
  onToggleIndicator?: (type: IndicatorType) => void;
  enabledIndicators?: Set<IndicatorType>;
}

const INTERVALS = ['1m', '5m', '15m', '1h', '4h', '1d'];

export function TopToolbar({ 
  symbol, 
  interval, 
  onIntervalChange, 
  currentLayout,
  onLayoutChange,
  onToggleIndicator = () => {},
  enabledIndicators = new Set()
}: TopToolbarProps) {
  return (
    <div className="flex items-center justify-between w-full h-full text-sm">
      <div className="flex items-center gap-4">
        {/* Symbol Search */}
        <div className="flex items-center gap-2 px-2 py-1 hover:bg-[#2a2e39] rounded cursor-pointer group">
          <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center text-[10px] font-bold text-white">
            ₿
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-[#d1d4dc] group-hover:text-white">
              {symbol.replace('-USD', '')}
            </span>
            <span className="text-[10px] text-slate-500">COINBASE</span>
          </div>
          <ChevronDown className="w-3 h-3 text-slate-500" />
        </div>

        <div className="w-px h-6 bg-[#2a2e39]" />

        {/* Timeframes */}
        <div className="flex items-center gap-1">
          {INTERVALS.map(int => (
            <button
              key={int}
              onClick={() => onIntervalChange(int)}
              className={`
                px-2 py-1 rounded hover:bg-[#2a2e39] transition-colors
                ${interval === int ? 'text-[#2962ff] font-medium' : 'text-[#d1d4dc]'}
              `}
            >
              {int}
            </button>
          ))}
          <ChevronDown className="w-3 h-3 text-slate-500 ml-1 cursor-pointer" />
        </div>

        <div className="w-px h-6 bg-[#2a2e39]" />

        {/* Chart Type */}
        <div className="flex items-center gap-1 px-2 py-1 hover:bg-[#2a2e39] rounded cursor-pointer">
          <BarChart2 className="w-5 h-5 text-[#d1d4dc]" />
        </div>

        {/* Indicators */}
        <IndicatorsMenu onToggleIndicator={onToggleIndicator} enabledIndicators={enabledIndicators} />
      </div>

      <div className="flex items-center gap-2">
        {/* Layout Selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="flex items-center gap-1 px-2 py-1 hover:bg-[#2a2e39] rounded cursor-pointer text-[#d1d4dc]">
              <LayoutGrid className="w-5 h-5" />
              <ChevronDown className="w-3 h-3" />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-[#1e222d] border-[#2a2e39] text-[#d1d4dc]">
            <DropdownMenuItem onClick={() => onLayoutChange('1x1')} className="hover:bg-[#2a2e39] cursor-pointer">
              Single View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onLayoutChange('2x1')} className="hover:bg-[#2a2e39] cursor-pointer">
              2 Charts (Vertical)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onLayoutChange('1x2')} className="hover:bg-[#2a2e39] cursor-pointer">
              2 Charts (Horizontal)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onLayoutChange('2x2')} className="hover:bg-[#2a2e39] cursor-pointer">
              4 Charts (Grid)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onLayoutChange('3x2')} className="hover:bg-[#2a2e39] cursor-pointer">
              6 Charts (Grid)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onLayoutChange('4x2')} className="hover:bg-[#2a2e39] cursor-pointer">
              8 Charts (Grid)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Settings */}
        <div className="p-2 hover:bg-[#2a2e39] rounded cursor-pointer text-[#d1d4dc]">
          <Settings className="w-5 h-5" />
        </div>

        {/* Screenshot */}
        <div className="p-2 hover:bg-[#2a2e39] rounded cursor-pointer text-[#d1d4dc]">
          <Camera className="w-5 h-5" />
        </div>

        {/* Publish Button */}
        <Button className="bg-[#2962ff] hover:bg-[#1e53e5] text-white h-8 px-4 ml-2">
          Publish
        </Button>
      </div>
    </div>
  );
}
