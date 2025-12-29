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

// Coinbase granularity in seconds
const INTERVAL_SECONDS: Record<string, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1h': 3600,
  '6h': 21600,
  '1d': 86400,
};

export function useCoinbaseChart(symbol: string = 'BTC-USD', interval: string = '5m') {
  const [state, setState] = useState<ChartState>({
    candles: [],
    isConnected: false,
    lastUpdate: null,
    error: null,
    currentPrice: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const currentCandleRef = useRef<CandleData | null>(null);
  const granularity = INTERVAL_SECONDS[interval] || 300;

  // Format symbol for Coinbase (e.g., BTCUSDT -> BTC-USD)
  const formatSymbol = (s: string) => {
    if (s.includes('-')) return s;
    // Basic mapping for common pairs
    const base = s.replace('USDT', '').replace('USD', '');
    return `${base}-USD`;
  };

  const coinbaseSymbol = formatSymbol(symbol);

  // Fetch historical data
  const fetchHistoricalData = async () => {
    try {
      const response = await fetch(
        `https://api.exchange.coinbase.com/products/${coinbaseSymbol}/candles?granularity=${granularity}`
      );
      
      if (!response.ok) throw new Error('Failed to fetch historical data');
      
      const data = await response.json();
      
      // Coinbase returns [time, low, high, open, close, volume]
      const candles: CandleData[] = data
        .map((d: number[]) => ({
          time: d[0],
          low: d[1],
          high: d[2],
          open: d[3],
          close: d[4],
          volume: d[5],
        }))
        .reverse(); // Coinbase returns newest first, we need oldest first

      setState((prev) => ({
        ...prev,
        candles,
        currentPrice: candles[candles.length - 1]?.close || null,
        error: null,
      }));

      // Set current candle reference for real-time updates
      if (candles.length > 0) {
        currentCandleRef.current = { ...candles[candles.length - 1] };
      }
    } catch (error) {
      console.error('Error fetching historical data:', error);
      setState((prev) => ({
        ...prev,
        error: 'Failed to load historical data',
      }));
    }
  };

  useEffect(() => {
    fetchHistoricalData();

    // Connect to WebSocket for real-time updates
    const connectWebSocket = () => {
      const ws = new WebSocket('wss://ws-feed.exchange.coinbase.com');

      ws.onopen = () => {
        console.log('Coinbase WebSocket connected');
        setState((prev) => ({ ...prev, isConnected: true, error: null }));
        
        // Subscribe to ticker channel for real-time price updates
        ws.send(JSON.stringify({
          type: 'subscribe',
          product_ids: [coinbaseSymbol],
          channels: ['ticker']
        }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'ticker' && data.price) {
            const price = parseFloat(data.price);
            const volume = parseFloat(data.last_size || '0');
            const time = new Date(data.time).getTime() / 1000;
            
            // Calculate current candle time bucket
            const candleTime = Math.floor(time / granularity) * granularity;

            setState((prev) => {
              const candles = [...prev.candles];
              let currentCandle = currentCandleRef.current;

              // If we moved to a new candle period
              if (!currentCandle || candleTime > currentCandle.time) {
                // Create new candle
                currentCandle = {
                  time: candleTime,
                  open: price,
                  high: price,
                  low: price,
                  close: price,
                  volume: volume,
                };
                candles.push(currentCandle);
                
                // Keep only last 300 candles
                if (candles.length > 300) candles.shift();
              } else {
                // Update existing candle
                currentCandle.close = price;
                currentCandle.high = Math.max(currentCandle.high, price);
                currentCandle.low = Math.min(currentCandle.low, price);
                currentCandle.volume += volume;
                
                // Update the last candle in the array
                candles[candles.length - 1] = { ...currentCandle };
              }

              currentCandleRef.current = currentCandle;

              return {
                ...prev,
                candles,
                currentPrice: price,
                lastUpdate: Date.now(),
              };
            });
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setState((prev) => ({ ...prev, isConnected: false, error: 'Connection error' }));
      };

      ws.onclose = () => {
        console.log('WebSocket closed');
        setState((prev) => ({ ...prev, isConnected: false }));
      };

      wsRef.current = ws;
    };

    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [symbol, interval, granularity, coinbaseSymbol]);

  return state;
}
