import { useEffect, useRef, useState } from 'react';

export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ChartState {
  candles: CandleData[];
  isConnected: boolean;
  lastUpdate: number | null;
  error: string | null;
}

const INTERVAL_MS: Record<string, number> = {
  '1m': 60000,
  '5m': 300000,
  '15m': 900000,
  '1h': 3600000,
  '4h': 14400000,
  '1d': 86400000,
};

export function useBinanceRealtime(symbol: string = 'BTCUSDT', interval: string = '5m') {
  const [state, setState] = useState<ChartState>({
    candles: [],
    isConnected: false,
    lastUpdate: null,
    error: null,
  });

  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastCandleTimeRef = useRef<number>(0);

  // Fetch klines data from Binance API
  const fetchKlines = async (limit: number = 50) => {
    try {
      const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;

      const response = await fetch(url, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const candles: CandleData[] = data.map((kline: any[]) => ({
        time: Math.floor(kline[0] / 1000),
        open: parseFloat(kline[1]),
        high: parseFloat(kline[2]),
        low: parseFloat(kline[3]),
        close: parseFloat(kline[4]),
        volume: parseFloat(kline[7]),
      }));

      return candles;
    } catch (error) {
      console.error('Error fetching klines:', error);
      throw error;
    }
  };

  useEffect(() => {
    let isActive = true;

    const initializeData = async () => {
      try {
        const candles = await fetchKlines(50);
        if (isActive) {
          setState((prev) => ({
            ...prev,
            candles,
            isConnected: true,
            error: null,
          }));
          if (candles.length > 0) {
            lastCandleTimeRef.current = candles[candles.length - 1].time;
          }
        }
      } catch (error) {
        if (isActive) {
          setState((prev) => ({
            ...prev,
            error: 'Failed to load historical data',
            isConnected: false,
          }));
        }
      }
    };

    // Initialize with historical data
    initializeData();

    // Set up polling for real-time updates
    const pollInterval = INTERVAL_MS[interval] || 300000;
    // Poll more frequently than the candle interval to catch updates
    const pollFrequency = Math.max(1000, pollInterval / 4);

    pollingIntervalRef.current = setInterval(async () => {
      try {
        const candles = await fetchKlines(5);
        if (isActive && candles.length > 0) {
          setState((prev) => {
            const existingCandles = [...prev.candles];
            const lastExistingTime = existingCandles[existingCandles.length - 1]?.time || 0;

            // Process new candles
            for (const newCandle of candles) {
              if (newCandle.time > lastExistingTime) {
                existingCandles.push(newCandle);
              } else if (newCandle.time === lastExistingTime && existingCandles.length > 0) {
                // Update the last candle if it's the same time (incomplete candle)
                existingCandles[existingCandles.length - 1] = newCandle;
              }
            }

            // Keep only last 100 candles for performance
            if (existingCandles.length > 100) {
              existingCandles.splice(0, existingCandles.length - 100);
            }

            return {
              ...prev,
              candles: existingCandles,
              isConnected: true,
              lastUpdate: Date.now(),
              error: null,
            };
          });
        }
      } catch (error) {
        console.error('Error polling klines:', error);
        setState((prev) => ({
          ...prev,
          error: 'Connection error',
          isConnected: false,
        }));
      }
    }, pollFrequency);

    return () => {
      isActive = false;
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [symbol, interval]);

  return state;
}
