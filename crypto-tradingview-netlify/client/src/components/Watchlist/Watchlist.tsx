import { useEffect, useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Search, MoreHorizontal, Plus, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface WatchlistItem {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
}

const DEFAULT_WATCHLIST = [
  'BTC-USD', 'ETH-USD', 'SOL-USD', 'DOGE-USD', 
  'ADA-USD', 'MATIC-USD', 'DOT-USD', 'LTC-USD',
  'XRP-USD', 'LINK-USD', 'UNI-USD', 'BCH-USD'
];

export function Watchlist({ onSelectSymbol }: { onSelectSymbol: (symbol: string) => void }) {
  const [watchlist, setWatchlist] = useState<string[]>(DEFAULT_WATCHLIST);
  const [items, setItems] = useState<Record<string, WatchlistItem>>({});
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [newSymbol, setNewSymbol] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const socket = new WebSocket('wss://ws-feed.exchange.coinbase.com');
    wsRef.current = socket;

    socket.onopen = () => {
      subscribeToSymbols(watchlist);
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'ticker') {
        setItems(prev => {
          const price = parseFloat(data.price);
          const open24h = parseFloat(data.open_24h);
          const change = price - open24h;
          const changePercent = (change / open24h) * 100;

          return {
            ...prev,
            [data.product_id]: {
              symbol: data.product_id,
              price,
              change,
              changePercent
            }
          };
        });
      }
    };

    setWs(socket);

    return () => {
      socket.close();
    };
  }, []);

  const subscribeToSymbols = (symbols: string[]) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'subscribe',
        product_ids: symbols,
        channels: ['ticker']
      }));
    }
  };

  const handleAddSymbol = () => {
    if (newSymbol) {
      const formattedSymbol = newSymbol.toUpperCase().includes('-USD') 
        ? newSymbol.toUpperCase() 
        : `${newSymbol.toUpperCase()}-USD`;
      
      if (!watchlist.includes(formattedSymbol)) {
        const updatedList = [...watchlist, formattedSymbol];
        setWatchlist(updatedList);
        subscribeToSymbols([formattedSymbol]);
        setNewSymbol('');
        setIsDialogOpen(false);
      }
    }
  };

  const handleRemoveSymbol = (e: React.MouseEvent, symbol: string) => {
    e.stopPropagation();
    const updatedList = watchlist.filter(s => s !== symbol);
    setWatchlist(updatedList);
    // Note: Coinbase doesn't support unsubscribe for specific symbols easily without resubscribing
    // For simplicity in this clone, we just stop rendering it
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="h-10 flex items-center justify-between px-3 border-b border-[#2a2e39]">
        <span className="text-sm font-medium">Watchlist</span>
        <div className="flex gap-2">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Plus className="w-4 h-4 text-slate-400 cursor-pointer hover:text-white" />
            </DialogTrigger>
            <DialogContent className="bg-[#1e222d] border-[#2a2e39] text-[#d1d4dc]">
              <DialogHeader>
                <DialogTitle>Add Symbol</DialogTitle>
              </DialogHeader>
              <div className="flex gap-2">
                <Input 
                  value={newSymbol}
                  onChange={(e) => setNewSymbol(e.target.value)}
                  placeholder="e.g. BTC"
                  className="bg-[#131722] border-[#2a2e39] text-white"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddSymbol()}
                />
                <Button onClick={handleAddSymbol} className="bg-[#2962ff] hover:bg-[#1e53e5]">
                  Add
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <MoreHorizontal className="w-4 h-4 text-slate-400 cursor-pointer hover:text-white" />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-[1fr_auto_auto] gap-4 px-3 py-2 text-xs text-slate-500 border-b border-[#2a2e39]">
          <span>Symbol</span>
          <span className="text-right">Last</span>
          <span className="text-right">Chg%</span>
        </div>
        
        {watchlist.map(symbol => {
          const item = items[symbol];
          const isPositive = item?.change >= 0;
          
          return (
            <div 
              key={symbol}
              onClick={() => onSelectSymbol(symbol)}
              className="grid grid-cols-[1fr_auto_auto] gap-4 px-3 py-2 hover:bg-[#2a2e39] cursor-pointer items-center group relative"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#d1d4dc] group-hover:text-white">
                  {symbol.replace('-USD', '')}
                </span>
                <span className="text-[10px] text-slate-500">USD</span>
              </div>
              
              <span className={cn(
                "text-sm font-medium text-right",
                isPositive ? "text-[#089981]" : "text-[#f23645]"
              )}>
                {item?.price ? item.price.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '—'}
              </span>
              
              <span className={cn(
                "text-xs text-right w-14 py-0.5 rounded",
                isPositive ? "bg-[#089981]/10 text-[#089981]" : "bg-[#f23645]/10 text-[#f23645]"
              )}>
                {item?.changePercent ? `${isPositive ? '+' : ''}${item.changePercent.toFixed(2)}%` : '—'}
              </span>

              <button 
                onClick={(e) => handleRemoveSymbol(e, symbol)}
                className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[#363a45] text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
