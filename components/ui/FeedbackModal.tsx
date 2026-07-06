'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { HelpCircle, AlertOctagon, Lightbulb, MessageSquare, ShieldAlert } from 'lucide-react';
import { Modal } from './Modal';
import { useToast } from './Toast';
import { db } from '@/lib/supabase';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CategoryType = 'query' | 'complaint' | 'suggestion';

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose }) => {
  const [category, setCategory] = useState<CategoryType>('suggestion');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { addToast } = useToast();

  const handleCategoryChange = (cat: CategoryType) => {
    setCategory(cat);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.length < 10) return;
    
    setLoading(true);
    try {
      // Submitting feedback to the DB (NO user_id is passed to maintain anonymity)
      await db.feedback.insert(category, message);
      
      addToast('Thank you! Your feedback has been submitted anonymously.', 'success');
      setMessage('');
      setCategory('suggestion');
      onClose();
    } catch (err: any) {
      addToast(err.message || 'Failed to submit feedback. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { id: 'query' as const, label: 'Query', icon: <HelpCircle className="w-4 h-4" />, color: 'text-blue-500' },
    { id: 'complaint' as const, label: 'Complaint', icon: <AlertOctagon className="w-4 h-4" />, color: 'text-rose-500' },
    { id: 'suggestion' as const, label: 'Suggestion', icon: <Lightbulb className="w-4 h-4" />, color: 'text-emerald-500' }
  ];

  const maxChars = 2000;
  const remainingChars = maxChars - message.length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Share Your Thoughts"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-sans font-medium">
          Your feedback is completely anonymous. We do not track or store your user profile, department details, or name with this feedback.
        </p>

        {/* Animated Tabs */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl gap-1">
          {categories.map(cat => {
            const isActive = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`relative flex items-center justify-center gap-1.5 flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-all duration-200 outline-none cursor-pointer ${
                  isActive 
                    ? 'bg-white text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-100 border border-slate-200/20' 
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-gray-200'
                }`}
              >
                <span className={cat.color}>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Text Area Input */}
        <div className="relative">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, maxChars))}
            placeholder={`Explain your ${category} here in detail...`}
            rows={6}
            disabled={loading}
            className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none transition-colors duration-200 resize-none font-sans font-medium"
          />
          
          {/* Character counter */}
          <div className="flex justify-between items-center mt-1.5 text-xs text-slate-400 dark:text-slate-500">
            <span>Minimum 10 characters</span>
            <span className={remainingChars < 100 ? 'text-amber-500' : ''}>
              {remainingChars} characters left
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
          <ShieldAlert className="w-4 h-4 text-slate-400" />
          <span>This form collects message text and timestamp only. No user profiles are logged.</span>
        </div>

        {/* Action Button */}
        <motion.button
          whileHover={{ scale: message.length >= 10 && !loading ? 1.02 : 1 }}
          whileTap={{ scale: message.length >= 10 && !loading ? 0.98 : 1 }}
          type="submit"
          disabled={message.length < 10 || loading}
          className={`w-full py-3 px-6 rounded-xl font-bold uppercase tracking-wider text-xs transition-all duration-200 ${
            message.length < 10 || loading
              ? 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-600 cursor-not-allowed border border-slate-200/10'
              : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/10 active:scale-[0.98]'
          }`}
        >
          {loading ? 'Submitting...' : 'Submit Anonymously'}
        </motion.button>
      </form>
    </Modal>
  );
};
