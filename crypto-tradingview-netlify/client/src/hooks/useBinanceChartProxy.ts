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

export function useBinanceChartProxy(symbol: string = 'BTCUSDT', interval: string = '5m') {
  const [state, setState] = useState<ChartState>({
    candles: [],
    isConnected: false,
    lastUpdate: null,
    error: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const historicalFetchedRef = useRef(false);

  // Fetch historical klines data from backend
  const fetchHistoricalData = async () => {
    try {
      const response = await fetch(`/api/klines/${symbol}/${interval}?limit=50`);
      if (!response.ok) throw new Error('Failed to fetch historical data');

      const data = await response.json();
      const candles: CandleData[] = data.map((kline: any[]) => ({
        time: Math.floor(kline[0] / 1000),
        open: parseFloat(kline[1]),
        high: parseFloat(kline[2]),
        low: parseFloat(kline[3]),
        close: parseFloat(kline[4]),
        volume: parseFloat(kline[7]),
      }));

      setState((prev) => ({
        ...prev,
        candles,
        error: null,
      }));

      historicalFetchedRef.current = true;
    } catch (error) {
      console.error('Error fetching historical data:', error);
      setState((prev) => ({
        ...prev,
        error: 'Failed to load historical data',
      }));
    }
  };

  useEffect(() => {
    // Fetch historical data first
    if (!historicalFetchedRef.current) {
      fetchHistoricalData();
    }

    const connectWebSocket = () => {
      try {
        // Determine WebSocket URL based on environment
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const wsUrl = `${protocol}//${host}`;

        console.log('Connecting to WebSocket proxy:', wsUrl);
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('WebSocket proxy connected');
          setState((prev) => ({
            ...prev,
            isConnected: true,
            error: null,
          }));

          // Subscribe to the symbol and interval
          ws.send(
            JSON.stringify({
              type: 'subscribe',
              symbol,
              interval,
            })
          );
        };

        ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);

            if (message.type === 'connected') {
              console.log('Successfully subscribed to', message.symbol, message.interval);
            } else if (message.type === 'kline') {
              const data = message.data;
              const kline = data.k;

              // Extract candlestick data
              const candle: CandleData = {
                time: Math.floor(kline.t / 1000),
                open: parseFloat(kline.o),
                high: parseFloat(kline.h),
                low: parseFloat(kline.l),
                close: parseFloat(kline.c),
                volume: parseFloat(kline.v),
              };

              setState((prev) => {
                const candles = [...prev.candles];

                // If the last candle has the same time, update it (incomplete candle)
                if (candles.length > 0 && candles[candles.length - 1].time === candle.time) {
                  candles[candles.length - 1] = candle;
                } else {
                  // Add new candle
                  candles.push(candle);
                  // Keep only last 100 candles for performance
                  if (candles.length > 100) {
                    candles.shift();
                  }
                }

                return {
                  ...prev,
                  candles,
                  lastUpdate: Date.now(),
                };
              });
            } else if (message.type === 'error') {
              console.error('WebSocket error:', message.message);
              setState((prev) => ({
                ...prev,
                error: message.message,
              }));
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          setState((prev) => ({
            ...prev,
            error: 'Connection error',
            isConnected: false,
          }));
        };

        ws.onclose = () => {
          console.log('WebSocket closed');
          setState((prev) => ({
            ...prev,
            isConnected: false,
          }));
          // Attempt to reconnect after 3 seconds
          reconnectTimeoutRef.current = setTimeout(connectWebSocket, 3000);
        };

        wsRef.current = ws;
      } catch (error) {
        console.error('Error connecting to WebSocket:', error);
        setState((prev) => ({
          ...prev,
          error: 'Failed to connect',
          isConnected: false,
        }));
      }
    };

    // Connect to WebSocket after a short delay to ensure historical data is loaded
    const wsTimeout = setTimeout(connectWebSocket, 500);

    return () => {
      clearTimeout(wsTimeout);
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [symbol, interval]);

  return state;
}
