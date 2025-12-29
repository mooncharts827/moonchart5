import { useEffect, useRef } from 'react';
import { useEffect as useEffectHook } from 'react';
import { createChart, ColorType, CandlestickSeries, HistogramSeries, LineSeries } from 'lightweight-charts';
import { useCoinbaseChart } from '@/hooks/useCoinbaseChart';
import { useIndicators } from '@/hooks/useIndicators';
import { Loader2, AlertCircle } from 'lucide-react';

interface TradingChartProps {
  symbol?: string;
  interval?: string;
  enabledIndicators?: Set<string>;
}

export default function TradingChart({ symbol = 'BTC-USD', interval = '5m', enabledIndicators = new Set() }: TradingChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const candleSeriesRef = useRef<any>(null);
  const volumeSeriesRef = useRef<any>(null);
  const indicatorSeriesRef = useRef<Map<string, any>>(new Map());

  const { candles, isConnected, error } = useCoinbaseChart(symbol, interval);
  const { indicators, configs, toggleIndicator } = useIndicators(candles);

  // Sync enabled indicators from props
  useEffectHook(() => {
    enabledIndicators.forEach(type => {
      if (!configs[type as any]?.enabled) {
        toggleIndicator(type as any);
      }
    });
  }, [enabledIndicators, configs, toggleIndicator]);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#131722' },
        textColor: '#d1d4dc',
      },
      grid: {
        vertLines: { color: '#2a2e39' },
        horzLines: { color: '#2a2e39' },
      },
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        borderColor: '#2a2e39',
      },
      rightPriceScale: {
        borderColor: '#2a2e39',
      },
      crosshair: {
        mode: 1,
        vertLine: {
          color: '#758696',
          width: 1,
          style: 3,
          labelBackgroundColor: '#758696',
        },
        horzLine: {
          color: '#758696',
          width: 1,
          style: 3,
          labelBackgroundColor: '#758696',
        },
      },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#089981',
      downColor: '#f23645',
      borderVisible: false,
      wickUpColor: '#089981',
      wickDownColor: '#f23645',
    });

    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: '#26a69a',
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: '',
    });

    chart.priceScale('').applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  useEffect(() => {
    if (candleSeriesRef.current && candles.length > 0) {
      candleSeriesRef.current.setData(candles);
      
      if (volumeSeriesRef.current) {
        const volumeData = candles.map(c => ({
          time: c.time,
          value: c.volume,
          color: c.close >= c.open ? 'rgba(8, 153, 129, 0.5)' : 'rgba(242, 54, 69, 0.5)',
        }));
        volumeSeriesRef.current.setData(volumeData);
      }

      // Update indicator series
      indicators.forEach((indicator) => {
        let series = indicatorSeriesRef.current.get(indicator.type);
        
        if (!series && chartRef.current) {
          const config = configs[indicator.type];
          series = chartRef.current.addSeries(LineSeries, {
            color: config.color || '#95E1D3',
            lineWidth: 2,
          });
          indicatorSeriesRef.current.set(indicator.type, series);
        }

        if (series && indicator.data) {
          if (indicator.type === 'bollingerBands') {
            const middleData = (indicator.data as any[]).map(p => ({
              time: p.time,
              value: p.middle,
            }));
            series.setData(middleData);
          } else if (indicator.type === 'macd') {
            const macdData = (indicator.data as any[]).map(p => ({
              time: p.time,
              value: p.macd,
            }));
            series.setData(macdData);
          } else if (indicator.type === 'stochastic') {
            const kData = (indicator.data as any).k.map((p: any) => ({
              time: p.time,
              value: p.value,
            }));
            series.setData(kData);
          } else {
            series.setData(indicator.data);
          }
        }
      });

      // Remove series for disabled indicators
      indicatorSeriesRef.current.forEach((series, type) => {
        if (!indicators.find(ind => ind.type === type)) {
          chartRef.current?.removeSeries(series);
          indicatorSeriesRef.current.delete(type);
        }
      });
    }
  }, [candles, indicators, configs]);

  return (
    <div className="relative w-full h-full group">
      {/* Chart Header Overlay */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="flex items-center gap-2 bg-[#131722]/80 backdrop-blur px-2 py-1 rounded border border-[#2a2e39]">
          <span className="font-bold text-[#d1d4dc]">{symbol.replace('-USD', '')}</span>
          <span className="text-xs text-slate-500">{interval}</span>
          <span className="text-xs text-slate-500">COINBASE</span>
        </div>
      </div>

      {/* Status Indicator */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        {!isConnected && !error && (
          <div className="flex items-center gap-2 text-yellow-500 bg-yellow-500/10 px-2 py-1 rounded text-[10px] font-medium">
            <Loader2 className="w-3 h-3 animate-spin" />
            Connecting
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 text-red-500 bg-red-500/10 px-2 py-1 rounded text-[10px] font-medium">
            <AlertCircle className="w-3 h-3" />
            {error}
          </div>
        )}
      </div>

      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
