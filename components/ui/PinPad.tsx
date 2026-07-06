'use client';

import React, { useEffect, useState } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { Delete, Check } from 'lucide-react';

interface PinPadProps {
  pin: string;
  onChange: (pin: string) => void;
  onConfirm?: (pin: string) => void;
  error?: boolean;
  disabled?: boolean;
}

export const PinPad: React.FC<PinPadProps> = ({
  pin,
  onChange,
  onConfirm,
  error = false,
  disabled = false
}) => {
  const controls = useAnimation();
  const [isPressing, setIsPressing] = useState<string | null>(null);

  // Trigger shake animation on error
  useEffect(() => {
    if (error) {
      controls.start({
        x: [0, -12, 12, -12, 12, -6, 6, 0],
        transition: { duration: 0.5, ease: 'easeInOut' }
      });
    }
  }, [error, controls]);

  const handleKeyPress = (num: string) => {
    if (disabled) return;
    if (pin.length < 6) {
      onChange(pin + num);
    }
  };

  const handleDelete = () => {
    if (disabled) return;
    if (pin.length > 0) {
      onChange(pin.slice(0, -1));
    }
  };

  const handleCheck = () => {
    if (disabled) return;
    if (pin.length === 6 && onConfirm) {
      onConfirm(pin);
    }
  };

  // Keyboard navigation support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.key >= '0' && e.key <= '9') {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Enter') {
        handleCheck();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin, disabled]);

  const buttons = [
    { type: 'number', val: '1' },
    { type: 'number', val: '2' },
    { type: 'number', val: '3' },
    { type: 'number', val: '4' },
    { type: 'number', val: '5' },
    { type: 'number', val: '6' },
    { type: 'number', val: '7' },
    { type: 'number', val: '8' },
    { type: 'number', val: '9' },
    { type: 'action', val: 'delete', icon: <Delete className="w-5 h-5 text-gray-500 dark:text-gray-400" /> },
    { type: 'number', val: '0' },
    { type: 'action', val: 'confirm', icon: <Check className={`w-5 h-5 ${pin.length === 6 ? 'text-emerald-500 dark:text-emerald-400 font-bold' : 'text-gray-300 dark:text-gray-600'}`} /> }
  ];

  return (
    <div className="flex flex-col items-center select-none w-full max-w-[280px]">
      {/* 6 Circles indicator (iPhone style) */}
      <motion.div
        animate={controls}
        className="flex items-center gap-4 mb-6 py-2"
      >
        {Array.from({ length: 6 }).map((_, idx) => {
          const isFilled = idx < pin.length;
          return (
            <div
              key={idx}
              className={`w-3.5 h-3.5 rounded-full border-2 transition-colors duration-200 ${
                error 
                  ? 'border-rose-500 bg-rose-500' 
                  : isFilled
                    ? 'border-blue-600 bg-blue-600 dark:border-blue-400 dark:bg-blue-400 shadow-md shadow-blue-500/20'
                    : 'border-slate-300 dark:border-slate-700 bg-transparent'
              }`}
            >
              {isFilled && !error && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-full h-full rounded-full bg-blue-600 dark:bg-blue-400"
                />
              )}
            </div>
          );
        })}
      </motion.div>

      {/* Grid Keyboard Layout */}
      <div className="grid grid-cols-3 gap-3 w-full">
        {buttons.map((btn, idx) => {
          const isAction = btn.type === 'action';
          const isConfirm = btn.val === 'confirm';
          const isDelete = btn.val === 'delete';
          
          let btnStyle = "flex items-center justify-center h-14 w-14 rounded-full font-sans text-xl font-medium transition-all duration-150 outline-none ";
          
          if (isAction) {
            if (isConfirm && pin.length === 6) {
              btnStyle += "bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 active:bg-emerald-500/30";
            } else {
              btnStyle += "bg-slate-100 border border-slate-200/50 hover:bg-slate-200/50 dark:bg-slate-800/40 dark:border-slate-800/40 dark:hover:bg-slate-800/70";
            }
          } else {
            btnStyle += "bg-white border border-slate-200/60 shadow-sm hover:border-slate-300 text-slate-800 dark:bg-slate-800 dark:border-slate-700/60 dark:text-slate-200 dark:hover:border-slate-600";
          }

          return (
            <motion.button
              key={idx}
              type="button"
              whileHover={{ scale: disabled ? 1 : 1.05 }}
              whileTap={{ scale: disabled ? 1 : 0.92 }}
              onClick={() => {
                if (isDelete) {
                  handleDelete();
                } else if (isConfirm) {
                  handleCheck();
                } else {
                  handleKeyPress(btn.val);
                }
              }}
              disabled={disabled}
              className={`${btnStyle} mx-auto cursor-pointer`}
            >
              {isAction ? btn.icon : btn.val}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
