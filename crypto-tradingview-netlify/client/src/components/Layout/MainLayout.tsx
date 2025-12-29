import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface MainLayoutProps {
  children: ReactNode;
  leftSidebar?: ReactNode;
  rightSidebar?: ReactNode;
  topToolbar?: ReactNode;
}

export function MainLayout({ children, leftSidebar, rightSidebar, topToolbar }: MainLayoutProps) {
  return (
    <div className="flex flex-col h-screen bg-[#131722] text-[#d1d4dc] overflow-hidden">
      {/* Top Toolbar */}
      <div className="h-12 border-b border-[#2a2e39] flex items-center px-2 bg-[#131722] shrink-0 z-20">
        {topToolbar}
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar (Drawing Tools) */}
        <div className="w-14 border-r border-[#2a2e39] flex flex-col items-center py-2 bg-[#131722] shrink-0 z-10">
          {leftSidebar}
        </div>

        {/* Main Chart Area */}
        <div className="flex-1 relative bg-[#131722] overflow-hidden">
          {children}
        </div>

        {/* Right Sidebar (Watchlist) */}
        <div className="w-72 border-l border-[#2a2e39] bg-[#131722] shrink-0 flex flex-col z-10">
          {rightSidebar}
        </div>
      </div>
    </div>
  );
}
