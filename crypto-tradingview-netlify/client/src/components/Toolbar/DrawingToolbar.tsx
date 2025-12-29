import { 
  MousePointer2, Crosshair, Minus, ArrowRight, 
  Type, Brush, Eraser, Trash2, Lock, Eye
} from 'lucide-react';
import { cn } from '@/lib/utils';

const TOOLS = [
  { icon: Crosshair, label: 'Crosshair' },
  { icon: MousePointer2, label: 'Cursor' },
  { separator: true },
  { icon: Minus, label: 'Trend Line' },
  { icon: ArrowRight, label: 'Arrow' },
  { separator: true },
  { icon: Brush, label: 'Brush' },
  { icon: Type, label: 'Text' },
  { separator: true },
  { icon: Eraser, label: 'Eraser' },
  { icon: Trash2, label: 'Clear All' },
];

export function DrawingToolbar() {
  return (
    <div className="flex flex-col gap-1 w-full py-2">
      {TOOLS.map((tool, i) => (
        tool.separator ? (
          <div key={i} className="h-px bg-[#2a2e39] my-1 mx-3" />
        ) : (
          <button
            key={i}
            className={cn(
              "w-10 h-10 flex items-center justify-center rounded hover:bg-[#2a2e39] text-slate-400 hover:text-white transition-colors mx-auto",
              tool.label === 'Crosshair' && "text-[#2962ff] bg-[#2a2e39]"
            )}
            title={tool.label}
          >
            {tool.icon && <tool.icon className="w-5 h-5" />}
          </button>
        )
      ))}
      
      <div className="mt-auto flex flex-col gap-1 pb-2">
        <button className="w-10 h-10 flex items-center justify-center rounded hover:bg-[#2a2e39] text-slate-400 hover:text-white mx-auto">
          <Lock className="w-5 h-5" />
        </button>
        <button className="w-10 h-10 flex items-center justify-center rounded hover:bg-[#2a2e39] text-slate-400 hover:text-white mx-auto">
          <Eye className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
