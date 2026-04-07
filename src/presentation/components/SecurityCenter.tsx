import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { ThreeDIcon } from './ui/ThreeDIcon';

export default function SecurityCenter({ onBack }: { onBack: () => void }) {
  return (
    <div className="h-full bg-[#0F0F1A] text-white font-sans rtl p-6">
      <header className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-full transition-colors">
          <ThreeDIcon icon={ChevronLeft} size={24} color="white" className="rotate-180" />
        </button>
        <h1 className="text-xl font-black">مركز الأمان</h1>
      </header>
      <div className="text-center text-white/50">قريباً...</div>
    </div>
  );
}
