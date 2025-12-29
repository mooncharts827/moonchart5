/**
 * Technical Indicators Library for Trading Charts
 * Provides calculations for common technical analysis indicators
 */

export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorPoint {
  time: number;
  value: number;
}

export interface BollingerBandsPoint {
  time: number;
  upper: number;
  middle: number;
  lower: number;
}

export interface MACDPoint {
  time: number;
  macd: number;
  signal: number;
  histogram: number;
}

/**
 * Simple Moving Average
 */
export function calculateSMA(candles: CandleData[], period: number): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  
  for (let i = period - 1; i < candles.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      sum += candles[j].close;
    }
    result.push({
      time: candles[i].time,
      value: sum / period,
    });
  }
  
  return result;
}

/**
 * Exponential Moving Average
 */
export function calculateEMA(candles: CandleData[], period: number): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  const multiplier = 2 / (period + 1);
  
  // Calculate initial SMA
  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += candles[i].close;
  }
  let ema = sum / period;
  result.push({
    time: candles[period - 1].time,
    value: ema,
  });
  
  // Calculate EMA for remaining candles
  for (let i = period; i < candles.length; i++) {
    ema = candles[i].close * multiplier + ema * (1 - multiplier);
    result.push({
      time: candles[i].time,
      value: ema,
    });
  }
  
  return result;
}

/**
 * Relative Strength Index (RSI)
 */
export function calculateRSI(candles: CandleData[], period: number = 14): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  
  if (candles.length < period + 1) return result;
  
  let gains = 0;
  let losses = 0;
  
  // Calculate initial gains and losses
  for (let i = 1; i <= period; i++) {
    const change = candles[i].close - candles[i - 1].close;
    if (change > 0) {
      gains += change;
    } else {
      losses += Math.abs(change);
    }
  }
  
  let avgGain = gains / period;
  let avgLoss = losses / period;
  
  // Calculate RSI for each subsequent candle
  for (let i = period + 1; i < candles.length; i++) {
    const change = candles[i].close - candles[i - 1].close;
    
    if (change > 0) {
      avgGain = (avgGain * (period - 1) + change) / period;
      avgLoss = (avgLoss * (period - 1)) / period;
    } else {
      avgGain = (avgGain * (period - 1)) / period;
      avgLoss = (avgLoss * (period - 1) + Math.abs(change)) / period;
    }
    
    const rs = avgGain / avgLoss;
    const rsi = 100 - 100 / (1 + rs);
    
    result.push({
      time: candles[i].time,
      value: rsi,
    });
  }
  
  return result;
}

/**
 * MACD (Moving Average Convergence Divergence)
 */
export function calculateMACD(
  candles: CandleData[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): MACDPoint[] {
  const result: MACDPoint[] = [];
  
  const fastEMA = calculateEMA(candles, fastPeriod);
  const slowEMA = calculateEMA(candles, slowPeriod);
  
  // Calculate MACD line (fast EMA - slow EMA)
  const macdLine: IndicatorPoint[] = [];
  const slowStartIndex = slowPeriod - 1;
  
  for (let i = 0; i < fastEMA.length; i++) {
    const slowIndex = i - (fastPeriod - slowPeriod);
    if (slowIndex >= 0 && slowIndex < slowEMA.length) {
      macdLine.push({
        time: fastEMA[i].time,
        value: fastEMA[i].value - slowEMA[slowIndex].value,
      });
    }
  }
  
  // Calculate signal line (EMA of MACD)
  const signalLine = calculateEMA(
    macdLine.map(p => ({
      time: p.time,
      open: p.value,
      high: p.value,
      low: p.value,
      close: p.value,
      volume: 0,
    })),
    signalPeriod
  );
  
  // Calculate histogram and combine
  for (let i = 0; i < macdLine.length; i++) {
    const signalIndex = i - (signalPeriod - 1);
    if (signalIndex >= 0 && signalIndex < signalLine.length) {
      result.push({
        time: macdLine[i].time,
        macd: macdLine[i].value,
        signal: signalLine[signalIndex].value,
        histogram: macdLine[i].value - signalLine[signalIndex].value,
      });
    }
  }
  
  return result;
}

/**
 * Bollinger Bands
 */
export function calculateBollingerBands(
  candles: CandleData[],
  period: number = 20,
  stdDevMultiplier: number = 2
): BollingerBandsPoint[] {
  const result: BollingerBandsPoint[] = [];
  
  for (let i = period - 1; i < candles.length; i++) {
    // Calculate SMA
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      sum += candles[j].close;
    }
    const sma = sum / period;
    
    // Calculate standard deviation
    let sumSquaredDiff = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = candles[j].close - sma;
      sumSquaredDiff += diff * diff;
    }
    const stdDev = Math.sqrt(sumSquaredDiff / period);
    
    result.push({
      time: candles[i].time,
      upper: sma + stdDev * stdDevMultiplier,
      middle: sma,
      lower: sma - stdDev * stdDevMultiplier,
    });
  }
  
  return result;
}

/**
 * Average True Range (ATR)
 */
export function calculateATR(candles: CandleData[], period: number = 14): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  
  if (candles.length < 2) return result;
  
  // Calculate true ranges
  const trueRanges: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const tr = Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - candles[i - 1].close),
      Math.abs(candles[i].low - candles[i - 1].close)
    );
    trueRanges.push(tr);
  }
  
  // Calculate ATR
  let atr = 0;
  for (let i = 0; i < period && i < trueRanges.length; i++) {
    atr += trueRanges[i];
  }
  atr /= period;
  
  result.push({
    time: candles[period].time,
    value: atr,
  });
  
  for (let i = period; i < trueRanges.length; i++) {
    atr = (atr * (period - 1) + trueRanges[i]) / period;
    result.push({
      time: candles[i + 1].time,
      value: atr,
    });
  }
  
  return result;
}

/**
 * Stochastic Oscillator
 */
export function calculateStochastic(
  candles: CandleData[],
  period: number = 14,
  smoothK: number = 3,
  smoothD: number = 3
): { k: IndicatorPoint[]; d: IndicatorPoint[] } {
  const kValues: IndicatorPoint[] = [];
  
  for (let i = period - 1; i < candles.length; i++) {
    let lowest = candles[i].low;
    let highest = candles[i].high;
    
    for (let j = i - period + 1; j <= i; j++) {
      lowest = Math.min(lowest, candles[j].low);
      highest = Math.max(highest, candles[j].high);
    }
    
    const k = ((candles[i].close - lowest) / (highest - lowest)) * 100;
    kValues.push({
      time: candles[i].time,
      value: k,
    });
  }
  
  // Smooth K line
  const smoothedK = calculateSMA(
    kValues.map(p => ({
      time: p.time,
      open: p.value,
      high: p.value,
      low: p.value,
      close: p.value,
      volume: 0,
    })),
    smoothK
  );
  
  // Smooth D line (SMA of K)
  const smoothedD = calculateSMA(
    smoothedK.map(p => ({
      time: p.time,
      open: p.value,
      high: p.value,
      low: p.value,
      close: p.value,
      volume: 0,
    })),
    smoothD
  );
  
  return {
    k: smoothedK,
    d: smoothedD,
  };
}

/**
 * Volume Moving Average
 */
export function calculateVolumeMA(candles: CandleData[], period: number): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  
  for (let i = period - 1; i < candles.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      sum += candles[j].volume;
    }
    result.push({
      time: candles[i].time,
      value: sum / period,
    });
  }
  
  return result;
}
