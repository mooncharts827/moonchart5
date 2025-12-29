import { useState } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { DrawingToolbar } from '@/components/Toolbar/DrawingToolbar';
import { TopToolbar } from '@/components/Toolbar/TopToolbar';
import { Watchlist } from '@/components/Watchlist/Watchlist';
import { MultiChartGrid, GridConfig } from '@/components/Layout/MultiChartGrid';
import { IndicatorType } from '@/hooks/useIndicators';
import { nanoid } from 'nanoid';

interface ChartState {
  id: string;
  symbol: string;
  interval: string;
  enabledIndicators: Set<IndicatorType>;
}

export default function Home() {
  const [layout, setLayout] = useState<GridConfig>('1x1');
  const [charts, setCharts] = useState<ChartState[]>([
    { 
      id: '1', 
      symbol: 'BTC-USD', 
      interval: '5m',
      enabledIndicators: new Set()
    }
  ]);
  const [activeChartId, setActiveChartId] = useState<string>('1');

  const activeChart = charts.find(c => c.id === activeChartId) || charts[0];

  const handleSymbolChange = (symbol: string) => {
    setCharts(prev => prev.map(chart => 
      chart.id === activeChartId ? { ...chart, symbol } : chart
    ));
  };

  const handleIntervalChange = (interval: string) => {
    setCharts(prev => prev.map(chart => 
      chart.id === activeChartId ? { ...chart, interval } : chart
    ));
  };

  const handleToggleIndicator = (indicatorType: IndicatorType) => {
    setCharts(prev => prev.map(chart => {
      if (chart.id === activeChartId) {
        const newIndicators = new Set(chart.enabledIndicators);
        if (newIndicators.has(indicatorType)) {
          newIndicators.delete(indicatorType);
        } else {
          newIndicators.add(indicatorType);
        }
        return { ...chart, enabledIndicators: newIndicators };
      }
      return chart;
    }));
  };

  const handleLayoutChange = (newLayout: GridConfig) => {
    setLayout(newLayout);
    
    // Ensure we have enough charts for the layout
    const capacity = getCapacity(newLayout);
    if (charts.length < capacity) {
      const newCharts = [...charts];
      while (newCharts.length < capacity) {
        newCharts.push({
          id: nanoid(),
          symbol: 'BTC-USD',
          interval: '5m',
          enabledIndicators: new Set()
        });
      }
      setCharts(newCharts);
    }
  };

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

  return (
    <MainLayout
      topToolbar={
        <TopToolbar 
          symbol={activeChart.symbol}
          interval={activeChart.interval}
          onIntervalChange={handleIntervalChange}
          currentLayout={layout}
          onLayoutChange={handleLayoutChange}
          onToggleIndicator={handleToggleIndicator}
          enabledIndicators={activeChart.enabledIndicators}
        />
      }
      leftSidebar={<DrawingToolbar />}
      rightSidebar={<Watchlist onSelectSymbol={handleSymbolChange} />}
    >
      <MultiChartGrid 
        layout={layout}
        activeChartId={activeChartId}
        charts={charts}
        onChartClick={setActiveChartId}
        onChartClose={(id) => {
          if (charts.length > 1) {
            setCharts(prev => prev.filter(c => c.id !== id));
            if (activeChartId === id) {
              setActiveChartId(charts[0].id);
            }
          }
        }}
      />
    </MainLayout>
  );
}
