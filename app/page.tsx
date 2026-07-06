'use client';

import React from 'react';
import { useAuth } from '@/lib/auth-context';

export default function Home() {
  const { loading } = useAuth();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white select-none">
      <div className="flex flex-col items-center gap-4">
        <h1 className="logo-font text-4xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400 italic">
          Hair Rap
        </h1>
        <p className="text-[10px] font-sans font-bold uppercase tracking-widest text-slate-500 -mt-2">
          by Yoyo
        </p>
        
        {/* Loading Spinner */}
        <div className="w-6 h-6 rounded-full border-2 border-slate-800 border-t-blue-500 animate-spin mt-4" />
        <span className="text-[10px] uppercase font-sans font-bold tracking-widest text-slate-600">
          Securing Connection...
        </span>
      </div>
    </div>
  );
}
