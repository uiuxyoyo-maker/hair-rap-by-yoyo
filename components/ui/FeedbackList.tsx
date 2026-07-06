'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, CheckCircle2, MessageSquare, AlertTriangle, Eye, EyeOff, Calendar, Reply, ShieldAlert } from 'lucide-react';
import { db } from '@/lib/supabase';
import { useToast } from './Toast';
import { formatLocalDateTime, formatLocalDateOnly } from '@/lib/utils';
import { Modal } from './Modal';

interface FeedbackItem {
  id: string;
  category: 'query' | 'complaint' | 'suggestion';
  message: string;
  created_at: string;
  is_read: boolean;
  hr_response: string | null;
  responded_at: string | null;
}

export const FeedbackList: React.FC = () => {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterRead, setFilterRead] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  
  // Response details
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [responseText, setResponseText] = useState('');
  const [submittingResponse, setSubmittingResponse] = useState(false);

  // Delete confirmation
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { addToast } = useToast();

  const fetchFeedback = async () => {
    setLoading(true);
    try {
      const data = await db.feedback.getFeedbackAll();
      setItems(data as FeedbackItem[]);
    } catch (e: any) {
      addToast(e.message || 'Failed to fetch feedback logs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  const handleToggleRead = async (id: string, currentRead: boolean) => {
    try {
      await db.feedback.markAsRead(id, !currentRead);
      setItems(prev =>
        prev.map(item => (item.id === id ? { ...item, is_read: !currentRead } : item))
      );
      addToast(`Feedback marked as ${!currentRead ? 'read' : 'unread'}.`, 'success');
    } catch (e: any) {
      addToast(e.message || 'Failed to update read status.', 'error');
    }
  };

  const handleOpenResponse = (item: FeedbackItem) => {
    setRespondingId(item.id);
    setResponseText(item.hr_response || '');
  };

  const handleSaveResponse = async () => {
    if (!respondingId) return;
    setSubmittingResponse(true);
    try {
      const updated = await db.feedback.respond(respondingId, responseText);
      setItems(prev =>
        prev.map(item =>
          item.id === respondingId
            ? { ...item, hr_response: updated.hr_response, responded_at: updated.responded_at, is_read: true }
            : item
        )
      );
      addToast('HR Follow-up response logged successfully.', 'success');
      setRespondingId(null);
      setResponseText('');
    } catch (e: any) {
      addToast(e.message || 'Failed to submit response.', 'error');
    } finally {
      setSubmittingResponse(false);
    }
  };

  const handleDeleteFeedback = async () => {
    if (!deletingId) return;
    try {
      await db.feedback.delete(deletingId);
      setItems(prev => prev.filter(item => item.id !== deletingId));
      addToast('Feedback record deleted.', 'success');
      setDeletingId(null);
    } catch (e: any) {
      addToast(e.message || 'Failed to delete feedback.', 'error');
    }
  };

  // Filter & Sort Logic
  const filteredItems = items
    .filter(item => {
      const categoryMatch = filterCategory === 'all' || item.category === filterCategory;
      const readMatch =
        filterRead === 'all' ||
        (filterRead === 'read' && item.is_read) ||
        (filterRead === 'unread' && !item.is_read);
      return categoryMatch && readMatch;
    })
    .sort((a, b) => {
      const timeA = new Date(a.created_at).getTime();
      const timeB = new Date(b.created_at).getTime();
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });

  const categoryBadges = {
    query: 'bg-blue-100 border-blue-200 text-blue-800 dark:bg-blue-900/30 dark:border-blue-800/40 dark:text-blue-400',
    complaint: 'bg-rose-100 border-rose-200 text-rose-800 dark:bg-rose-900/30 dark:border-rose-800/40 dark:text-rose-400',
    suggestion: 'bg-emerald-100 border-emerald-200 text-emerald-800 dark:bg-emerald-900/30 dark:border-emerald-800/40 dark:text-emerald-400'
  };

  return (
    <div className="space-y-6">
      {/* Controls / Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          {/* Category Filter */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Category</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
            >
              <option value="all">All Categories</option>
              <option value="query">Queries</option>
              <option value="complaint">Complaints</option>
              <option value="suggestion">Suggestions</option>
            </select>
          </div>

          {/* Read Status Filter */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Read Status</label>
            <select
              value={filterRead}
              onChange={(e) => setFilterRead(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
            >
              <option value="all">All Statuses</option>
              <option value="unread">Unread Only</option>
              <option value="read">Read Only</option>
            </select>
          </div>

          {/* Sorting Order */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sort By Date</label>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        <button
          onClick={fetchFeedback}
          className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 border border-blue-600/20 dark:border-blue-400/20 rounded-xl hover:bg-blue-500/5 transition-colors cursor-pointer"
        >
          Refresh Feed
        </button>
      </div>

      {/* Info Warning Banner */}
      <div className="flex items-start gap-2.5 p-4 rounded-xl border border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300 text-xs font-sans font-medium leading-relaxed shadow-sm">
        <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <div>
          <strong>Strict Anonymity Rule:</strong> To preserve employee trust, no names, user accounts, departments, or machine identifiers are saved or linked to this feedback list. This database table stores only categories, feedback text, and dates.
        </div>
      </div>

      {/* Feedback Feed */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500 dark:text-slate-400">
          <div className="w-8 h-8 rounded-full border-2 border-slate-300 dark:border-slate-700 border-t-blue-500 animate-spin mb-4" />
          <span className="text-sm font-semibold tracking-wide">Loading anonymous feedback feed...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/50 dark:border-slate-700/40 shadow-sm text-slate-500 dark:text-slate-400">
          <MessageSquare className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-base font-semibold mb-1">No feedback records found</p>
          <p className="text-xs">Adjust your filter options or check back later.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          <AnimatePresence>
            {filteredItems.map(item => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ type: 'spring', damping: 20, stiffness: 200 }}
                className={`group p-6 rounded-2xl border shadow-sm flex flex-col justify-between gap-4 transition-all duration-300 ${
                  !item.is_read
                    ? 'bg-blue-500/[0.02] border-blue-500/20 shadow-blue-500/[0.02] dark:bg-slate-900/50 dark:border-blue-500/10'
                    : 'bg-white border-slate-200/60 dark:bg-slate-800 dark:border-slate-700/50'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Category */}
                    <span className={`px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider rounded-md border ${categoryBadges[item.category]}`}>
                      {item.category}
                    </span>
                    {/* Read Indicator Dot */}
                    {!item.is_read && (
                      <span className="flex h-2 w-2 rounded-full bg-blue-500 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                      </span>
                    )}
                  </div>

                  {/* Date / Time */}
                  <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                    {formatLocalDateTime(item.created_at)}
                  </span>
                </div>

                {/* Message Body */}
                <p className="text-sm font-sans font-medium text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                  {item.message}
                </p>

                {/* HR Response Area */}
                {item.hr_response && (
                  <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/30 text-xs">
                    <div className="flex items-center justify-between mb-1.5 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Reply className="w-3.5 h-3.5 transform scale-x-[-1]" />
                        <span>HR Follow-Up Log</span>
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium font-mono">
                        Logged {formatLocalDateTime(item.responded_at)}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 font-medium break-words italic">
                      &ldquo;{item.hr_response}&rdquo;
                    </p>
                  </div>
                )}

                {/* Footer Controls */}
                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-900/60 pt-4 mt-1">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleRead(item.id, item.is_read)}
                      className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider py-1.5 px-3 rounded-lg border border-slate-200/50 hover:bg-slate-50 dark:border-slate-700/50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      {item.is_read ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Mark Unread</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Mark Read</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleOpenResponse(item)}
                      className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider py-1.5 px-3 rounded-lg border border-slate-200/50 hover:bg-slate-50 dark:border-slate-700/50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <Reply className="w-3.5 h-3.5" />
                      <span>{item.hr_response ? 'Edit Log' : 'Add Log'}</span>
                    </button>
                  </div>

                  <button
                    onClick={() => setDeletingId(item.id)}
                    className="p-1.5 rounded-lg border border-transparent hover:border-rose-500/10 hover:bg-rose-500/5 text-slate-400 hover:text-rose-500 transition-all duration-200 cursor-pointer"
                    aria-label="Delete feedback"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Response Drawer Modal */}
      <Modal
        isOpen={respondingId !== null}
        onClose={() => setRespondingId(null)}
        title="Add Follow-up Response Log"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-sans leading-relaxed">
            Record how HR resolved this anonymous query or complaint. Note that since this submission contains no user identifiers, this log is saved internally for HR tracking purposes and is NOT transmitted back to any employee dashboard.
          </p>

          <textarea
            value={responseText}
            onChange={(e) => setResponseText(e.target.value)}
            placeholder="Type HR resolution or follow-up notes..."
            rows={4}
            disabled={submittingResponse}
            className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 placeholder-slate-400 text-sm focus:border-blue-500 focus:outline-none transition-colors duration-200 resize-none font-sans font-medium"
          />

          <div className="flex gap-3">
            <button
              onClick={() => setRespondingId(null)}
              className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveResponse}
              disabled={submittingResponse || !responseText.trim()}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {submittingResponse ? 'Saving...' : 'Save Log'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deletingId !== null}
        onClose={() => setDeletingId(null)}
        title="Confirm Deletion"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-sans font-medium">
            Are you sure you want to permanently delete this feedback entry? This action cannot be undone.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setDeletingId(null)}
              className="flex-1 py-2 border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-700 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteFeedback}
              className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
