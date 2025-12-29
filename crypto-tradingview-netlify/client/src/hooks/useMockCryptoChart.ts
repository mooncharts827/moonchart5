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
  currentPrice: number;
}

const INTERVAL_MS: Record<string, number> = {
  '1m': 60000,
  '5m': 300000,
  '15m': 900000,
  '1h': 3600000,
  '4h': 14400000,
  '1d': 86400000,
};

// Initial prices for different cryptocurrencies
const INITIAL_PRICES: Record<string, number> = {
  'BTCUSDT': 87500,
  'ETHUSDT': 3200,
  'BNBUSDT': 620,
  'ADAUSDT': 1.05,
  'XRPUSDT': 2.45,
  'DOGEUSDT': 0.42,
  'MATICUSDT': 0.85,
  'SOLUSDT': 195,
  'LTCUSDT': 140,
  'AVAXUSDT': 35,
};

export function useMockCryptoChart(symbol: string = 'BTCUSDT', interval: string = '5m') {
  const [state, setState] = useState<ChartState>({
    candles: [],
    isConnected: true,
    lastUpdate: null,
    error: null,
    currentPrice: INITIAL_PRICES[symbol] || 50000,
  });

  const priceRef = useRef(INITIAL_PRICES[symbol] || 50000);
  const candleGeneratorRef = useRef<NodeJS.Timeout | null>(null);
  const priceUpdateRef = useRef<NodeJS.Timeout | null>(null);
  const lastCandleTimeRef = useRef<number>(0);
  const currentCandleRef = useRef<CandleData | null>(null);

  const intervalMs = INTERVAL_MS[interval] || 300000;

  // Generate realistic price movement using random walk
  const generatePriceUpdate = () => {
    const volatility = 0.008; // 0.8% volatility per update
    const drift = 0.0001; // Slight upward drift
    const change = (Math.random() - 0.5 + drift) * 2 * volatility * priceRef.current;
    priceRef.current = Math.max(priceRef.current + change, 0.01); // Prevent negative prices
    return priceRef.current;
  };

  // Generate candlestick data
  const generateCandles = () => {
    const now = Math.floor(Date.now() / 1000);
    const candleTime = Math.floor(now / (intervalMs / 1000)) * (intervalMs / 1000);

    // If this is a new candle period
    if (candleTime > lastCandleTimeRef.current) {
      // Add the previous candle if it exists
      if (currentCandleRef.current) {
        setState((prev) => {
          const candles = [...prev.candles];
          candles.push(currentCandleRef.current!);
          
          // Keep only last 100 candles
          if (candles.length > 100) {
            candles.shift();
          }

          return {
            ...prev,
            candles,
            lastUpdate: Date.now(),
          };
        });
      }

      // Create new candle
      const open = priceRef.current;
      const volatility = 0.01; // 1% intra-candle volatility
      const high = open * (1 + Math.random() * volatility);
      const low = open * (1 - Math.random() * volatility);
      const close = low + Math.random() * (high - low);
      const volume = Math.random() * 1000000;

      currentCandleRef.current = {
        time: candleTime,
        open,
        high,
        low,
        close,
        volume,
      };

      lastCandleTimeRef.current = candleTime;
    } else if (currentCandleRef.current) {
      // Update current candle with new price
      const newPrice = generatePriceUpdate();
      currentCandleRef.current.close = newPrice;
      currentCandleRef.current.high = Math.max(currentCandleRef.current.high, newPrice);
      currentCandleRef.current.low = Math.min(currentCandleRef.current.low, newPrice);
      currentCandleRef.current.volume += Math.random() * 50000;

      setState((prev) => {
        const candles = [...prev.candles];
        if (candles.length > 0) {
          candles[candles.length - 1] = currentCandleRef.current!;
        } else if (currentCandleRef.current) {
          candles.push(currentCandleRef.current);
        }

        return {
          ...prev,
          candles,
          currentPrice: newPrice,
          lastUpdate: Date.now(),
        };
      });
    }
  };

  useEffect(() => {
    // Reset price for new symbol
    priceRef.current = INITIAL_PRICES[symbol] || 50000;
    lastCandleTimeRef.current = 0;
    currentCandleRef.current = null;

    // Generate initial candles
    for (let i = 0; i < 50; i++) {
      const now = Math.floor(Date.now() / 1000);
      const candleTime = now - (50 - i) * (intervalMs / 1000);
      
      // Simulate historical price movement
      const historicalPrice = priceRef.current * (1 + (Math.random() - 0.5) * 0.05);
      const open = historicalPrice;
      const volatility = 0.01;
      const high = open * (1 + Math.random() * volatility);
      const low = open * (1 - Math.random() * volatility);
      const close = low + Math.random() * (high - low);

      setState((prev) => ({
        ...prev,
        candles: [
          ...prev.candles,
          {
            time: candleTime,
            open,
            high,
            low,
            close,
            volume: Math.random() * 1000000,
          },
        ],
      }));
    }

    // Update price every 2 seconds
    priceUpdateRef.current = window.setInterval(() => {
      generateCandles();
    }, 2000) as any;

    return () => {
      if (priceUpdateRef.current) {
        window.clearInterval(priceUpdateRef.current);
      }
      if (candleGeneratorRef.current) {
        window.clearInterval(candleGeneratorRef.current);
      }
    };
  }, [symbol, interval, intervalMs]);

  return state;
}
