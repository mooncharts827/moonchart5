import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { IndicatorType } from '@/hooks/useIndicators';

interface IndicatorsMenuProps {
  onToggleIndicator: (type: IndicatorType) => void;
  enabledIndicators: Set<IndicatorType>;
}

const INDICATORS: { type: IndicatorType; label: string; description: string }[] = [
  { type: 'sma', label: 'SMA', description: 'Simple Moving Average' },
  { type: 'ema', label: 'EMA', description: 'Exponential Moving Average' },
  { type: 'rsi', label: 'RSI', description: 'Relative Strength Index' },
  { type: 'macd', label: 'MACD', description: 'Moving Average Convergence Divergence' },
  { type: 'bollingerBands', label: 'Bollinger Bands', description: 'Bollinger Bands' },
  { type: 'atr', label: 'ATR', description: 'Average True Range' },
  { type: 'stochastic', label: 'Stochastic', description: 'Stochastic Oscillator' },
  { type: 'volumeMA', label: 'Volume MA', description: 'Volume Moving Average' },
];

export function IndicatorsMenu({ onToggleIndicator, enabledIndicators }: IndicatorsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="flex items-center gap-1 px-2 py-1 hover:bg-[#2a2e39] text-[#d1d4dc] h-8"
        >
          <span className="text-sm">Indicators</span>
          <ChevronDown className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="bg-[#1e222d] border-[#2a2e39] text-[#d1d4dc] w-48">
        {INDICATORS.map((indicator, index) => (
          <div key={indicator.type}>
            <DropdownMenuItem
              onClick={() => {
                onToggleIndicator(indicator.type);
              }}
              className="hover:bg-[#2a2e39] cursor-pointer flex items-center justify-between"
            >
              <div className="flex flex-col">
                <span className="font-medium">{indicator.label}</span>
                <span className="text-xs text-slate-400">{indicator.description}</span>
              </div>
              {enabledIndicators.has(indicator.type) && (
                <span className="ml-2 text-green-400">✓</span>
              )}
            </DropdownMenuItem>
            {index < INDICATORS.length - 1 && <DropdownMenuSeparator className="bg-[#2a2e39]" />}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
