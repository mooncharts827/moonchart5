import express from "express";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import path from "path";
import { fileURLToPath } from "url";
import WebSocket from "ws";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ClientConnection {
  ws: WebSocket;
  binanceWs: WebSocket | null;
  symbol: string;
  interval: string;
}

const clients: Map<string, ClientConnection> = new Map();
const binanceConnections: Map<string, WebSocket> = new Map();

async function startServer() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  // Middleware
  app.use(express.json());

  // CORS headers
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type");
    next();
  });

  // REST API endpoint to fetch historical klines
  app.get("/api/klines/:symbol/:interval", async (req, res) => {
    try {
      const { symbol, interval } = req.params;
      const limit = req.query.limit || 50;

      const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Failed to fetch from Binance");
      }

      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Error fetching klines:", error);
      res.status(500).json({ error: "Failed to fetch klines" });
    }
  });

  // WebSocket connection handler
  wss.on("connection", (ws) => {
    const clientId = Math.random().toString(36).substr(2, 9);
    console.log(`Client connected: ${clientId}`);

    clients.set(clientId, {
      ws,
      binanceWs: null,
      symbol: "BTCUSDT",
      interval: "5m",
    });

    ws.on("message", (data) => {
      try {
        const message = JSON.parse(data.toString());
        const client = clients.get(clientId);

        if (!client) return;

        if (message.type === "subscribe") {
          const { symbol, interval } = message;
          client.symbol = symbol;
          client.interval = interval;

          // Close existing Binance connection
          if (client.binanceWs) {
            client.binanceWs.close();
          }

          // Create new Binance WebSocket connection
          const stream = `${symbol.toLowerCase()}@klines_${interval}`;
          const binanceWsUrl = `wss://stream.binance.com:9443/ws/${stream}`;

          console.log(`Connecting to Binance: ${binanceWsUrl}`);

          const binanceWs = new WebSocket(binanceWsUrl);

          binanceWs.on("open", () => {
            console.log(`Binance WebSocket opened for ${stream}`);
            client.ws.send(
              JSON.stringify({
                type: "connected",
                symbol,
                interval,
              })
            );
          });

          binanceWs.on("message", (data) => {
            try {
              const klineData = JSON.parse(data.toString());
              // Forward the kline data to the client
              client.ws.send(
                JSON.stringify({
                  type: "kline",
                  data: klineData,
                })
              );
            } catch (error) {
              console.error("Error parsing Binance message:", error);
            }
          });

          binanceWs.on("error", (error) => {
            console.error("Binance WebSocket error:", error);
            client.ws.send(
              JSON.stringify({
                type: "error",
                message: "Binance connection error",
              })
            );
          });

          binanceWs.on("close", () => {
            console.log(`Binance WebSocket closed for ${stream}`);
            if (client.binanceWs === binanceWs) {
              client.binanceWs = null;
            }
          });

          client.binanceWs = binanceWs;
        }
      } catch (error) {
        console.error("Error handling WebSocket message:", error);
      }
    });

    ws.on("close", () => {
      console.log(`Client disconnected: ${clientId}`);
      const client = clients.get(clientId);
      if (client && client.binanceWs) {
        client.binanceWs.close();
      }
      clients.delete(clientId);
    });

    ws.on("error", (error) => {
      console.error(`WebSocket error for ${clientId}:`, error);
    });
  });

  // Serve static files from dist/public in production
  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  app.use(express.static(staticPath));

  // Handle client-side routing - serve index.html for all routes
  app.get("*", (_req, res) => {
    res.sendFile(path.join(staticPath, "index.html"));
  });

  const port = process.env.PORT || 3000;

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
