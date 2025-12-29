import { useState, useCallback, useMemo } from 'react';
import {
  CandleData,
  IndicatorPoint,
  BollingerBandsPoint,
  MACDPoint,
  calculateSMA,
  calculateEMA,
  calculateRSI,
  calculateMACD,
  calculateBollingerBands,
  calculateATR,
  calculateStochastic,
  calculateVolumeMA,
} from '@/lib/indicators';

export type IndicatorType = 
  | 'sma' 
  | 'ema' 
  | 'rsi' 
  | 'macd' 
  | 'bollingerBands' 
  | 'atr' 
  | 'stochastic' 
  | 'volumeMA';

export interface IndicatorConfig {
  type: IndicatorType;
  enabled: boolean;
  parameters: Record<string, number>;
  color?: string;
}

export interface IndicatorData {
  type: IndicatorType;
  data: IndicatorPoint[] | BollingerBandsPoint[] | MACDPoint[] | { k: IndicatorPoint[]; d: IndicatorPoint[] };
}

const DEFAULT_CONFIGS: Record<IndicatorType, IndicatorConfig> = {
  sma: {
    type: 'sma',
    enabled: false,
    parameters: { period: 20 },
    color: '#FF6B6B',
  },
  ema: {
    type: 'ema',
    enabled: false,
    parameters: { period: 12 },
    color: '#4ECDC4',
  },
  rsi: {
    type: 'rsi',
    enabled: false,
    parameters: { period: 14 },
    color: '#95E1D3',
  },
  macd: {
    type: 'macd',
    enabled: false,
    parameters: { fastPeriod: 12, slowPeriod: 26, signalPeriod: 9 },
    color: '#F38181',
  },
  bollingerBands: {
    type: 'bollingerBands',
    enabled: false,
    parameters: { period: 20, stdDevMultiplier: 2 },
    color: '#AA96DA',
  },
  atr: {
    type: 'atr',
    enabled: false,
    parameters: { period: 14 },
    color: '#FCBAD3',
  },
  stochastic: {
    type: 'stochastic',
    enabled: false,
    parameters: { period: 14, smoothK: 3, smoothD: 3 },
    color: '#A8D8EA',
  },
  volumeMA: {
    type: 'volumeMA',
    enabled: false,
    parameters: { period: 20 },
    color: '#FFD3B6',
  },
};

export function useIndicators(candles: CandleData[]) {
  const [configs, setConfigs] = useState<Record<IndicatorType, IndicatorConfig>>(DEFAULT_CONFIGS);

  // Calculate all enabled indicators
  const indicators = useMemo(() => {
    const result: IndicatorData[] = [];

    if (candles.length === 0) return result;

    try {
      if (configs.sma.enabled) {
        result.push({
          type: 'sma',
          data: calculateSMA(candles, configs.sma.parameters.period),
        });
      }

      if (configs.ema.enabled) {
        result.push({
          type: 'ema',
          data: calculateEMA(candles, configs.ema.parameters.period),
        });
      }

      if (configs.rsi.enabled) {
        result.push({
          type: 'rsi',
          data: calculateRSI(candles, configs.rsi.parameters.period),
        });
      }

      if (configs.macd.enabled) {
        result.push({
          type: 'macd',
          data: calculateMACD(
            candles,
            configs.macd.parameters.fastPeriod,
            configs.macd.parameters.slowPeriod,
            configs.macd.parameters.signalPeriod
          ),
        });
      }

      if (configs.bollingerBands.enabled) {
        result.push({
          type: 'bollingerBands',
          data: calculateBollingerBands(
            candles,
            configs.bollingerBands.parameters.period,
            configs.bollingerBands.parameters.stdDevMultiplier
          ),
        });
      }

      if (configs.atr.enabled) {
        result.push({
          type: 'atr',
          data: calculateATR(candles, configs.atr.parameters.period),
        });
      }

      if (configs.stochastic.enabled) {
        result.push({
          type: 'stochastic',
          data: calculateStochastic(
            candles,
            configs.stochastic.parameters.period,
            configs.stochastic.parameters.smoothK,
            configs.stochastic.parameters.smoothD
          ),
        });
      }

      if (configs.volumeMA.enabled) {
        result.push({
          type: 'volumeMA',
          data: calculateVolumeMA(candles, configs.volumeMA.parameters.period),
        });
      }
    } catch (error) {
      console.error('Error calculating indicators:', error);
    }

    return result;
  }, [candles, configs]);

  const toggleIndicator = useCallback((type: IndicatorType) => {
    setConfigs((prev) => ({
      ...prev,
      [type]: {
        ...prev[type],
        enabled: !prev[type].enabled,
      },
    }));
  }, []);

  const updateIndicatorConfig = useCallback(
    (type: IndicatorType, parameters: Record<string, number>) => {
      setConfigs((prev) => ({
        ...prev,
        [type]: {
          ...prev[type],
          parameters,
        },
      }));
    },
    []
  );

  const resetIndicators = useCallback(() => {
    setConfigs(DEFAULT_CONFIGS);
  }, []);

  return {
    configs,
    indicators,
    toggleIndicator,
    updateIndicatorConfig,
    resetIndicators,
  };
}
