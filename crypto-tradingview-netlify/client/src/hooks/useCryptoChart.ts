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
  currentPrice: number | null;
}

const INTERVAL_MS: Record<string, number> = {
  '1m': 60000,
  '5m': 300000,
  '15m': 900000,
  '1h': 3600000,
  '4h': 14400000,
  '1d': 86400000,
};

// Crypto IDs for CoinGecko
const CRYPTO_IDS: Record<string, string> = {
  'BTCUSDT': 'bitcoin',
  'ETHUSDT': 'ethereum',
  'BNBUSDT': 'binancecoin',
  'ADAUSDT': 'cardano',
  'XRPUSDT': 'ripple',
  'DOGEUSDT': 'dogecoin',
  'MATICUSDT': 'matic-network',
  'SOLUSDT': 'solana',
  'LTCUSDT': 'litecoin',
  'AVAXUSDT': 'avalanche-2',
};

export function useCryptoChart(symbol: string = 'BTCUSDT', interval: string = '5m') {
  const [state, setState] = useState<ChartState>({
    candles: [],
    isConnected: false,
    lastUpdate: null,
    error: null,
    currentPrice: null,
  });

  const candleGeneratorRef = useRef<NodeJS.Timeout | null>(null);
  const priceUpdateRef = useRef<NodeJS.Timeout | null>(null);
  const lastCandleTimeRef = useRef<number>(0);
  const currentCandleRef = useRef<CandleData | null>(null);

  const cryptoId = CRYPTO_IDS[symbol] || 'bitcoin';
  const intervalMs = INTERVAL_MS[interval] || 300000;

  // Fetch current price and generate realistic candlestick data
  const fetchPriceAndGenerateCandles = async () => {
    try {
      const response = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${cryptoId}&vs_currencies=usd&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true`
      );
      
      if (!response.ok) throw new Error('Failed to fetch price');
      
      const data = await response.json();
      const price = data[cryptoId]?.usd;
      
      if (!price) throw new Error('Invalid price data');

      setState((prev) => ({
        ...prev,
        currentPrice: price,
        isConnected: true,
        error: null,
      }));

      // Generate realistic candlestick data based on current price
      // Simulate volatility with random walk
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
        const volatility = 0.005; // 0.5% volatility
        const priceChange = (Math.random() - 0.5) * 2 * volatility * price;
        const open = price + priceChange;
        const close = price;
        const high = Math.max(open, close) * (1 + Math.random() * 0.002);
        const low = Math.min(open, close) * (1 - Math.random() * 0.002);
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
        currentCandleRef.current.close = price;
        currentCandleRef.current.high = Math.max(currentCandleRef.current.high, price);
        currentCandleRef.current.low = Math.min(currentCandleRef.current.low, price);
        currentCandleRef.current.volume += Math.random() * 10000;

        setState((prev) => {
          const candles = [...prev.candles];
          if (candles.length > 0) {
            candles[candles.length - 1] = currentCandleRef.current!;
          } else {
            candles.push(currentCandleRef.current!);
          }

          return {
            ...prev,
            candles,
            lastUpdate: Date.now(),
          };
        });
      }
    } catch (error) {
      console.error('Error fetching price:', error);
      setState((prev) => ({
        ...prev,
        error: 'Failed to fetch price data',
        isConnected: false,
      }));
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchPriceAndGenerateCandles();

    // Update price every 5 seconds for smooth updates
    priceUpdateRef.current = setInterval(fetchPriceAndGenerateCandles, 5000);

    return () => {
      if (priceUpdateRef.current) {
        clearInterval(priceUpdateRef.current);
      }
      if (candleGeneratorRef.current) {
        clearInterval(candleGeneratorRef.current);
      }
    };
  }, [symbol, interval, cryptoId, intervalMs]);

  return state;
}
