"use client";

import React, { useState } from "react";
import type { CommunityComment } from "@/lib/types";
import { Send, Loader2 } from "lucide-react";

interface CommentSectionProps {
  comments: CommunityComment[];
  currentUserId?: string;
  onAddComment: (content: string) => Promise<void>;
  isLoading?: boolean;
}

export default function CommentSection({ comments, currentUserId, onAddComment, isLoading = false }: CommentSectionProps) {
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setIsSubmitting(true);
      setError("");
      await onAddComment(newComment);
      setNewComment("");
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to post comment");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mt-8" aria-labelledby="comments-heading">
      <h3 id="comments-heading" className="text-xl font-bold text-gray-900 dark:text-white mb-6">
        Comments ({comments.length})
      </h3>

      {/* Comment Form */}
      {currentUserId ? (
        <form onSubmit={handleSubmit} className="mb-8" aria-label="Add a comment">
          {error && <p className="text-sm text-red-500 mb-2" role="alert">{error}</p>}
          <div className="relative">
            <textarea
              className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 pr-14 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-gray-900 dark:text-white resize-none"
              rows={3}
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              aria-label="Comment text"
              required
            />
            <button
              type="submit"
              disabled={isSubmitting || !newComment.trim()}
              className="absolute bottom-3 right-3 p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
              aria-label="Post comment"
            >
              {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-8 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
          <p className="text-gray-600 dark:text-gray-300">Please log in to leave a comment.</p>
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-6">
        {isLoading ? (
          <div className="flex justify-center p-4">
            <Loader2 className="animate-spin text-blue-500" size={24} />
          </div>
        ) : comments.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-4">No comments yet. Be the first to share your thoughts!</p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="flex space-x-4 rtl:space-x-reverse">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 font-bold" aria-hidden="true">
                  {comment.author?.full_name?.charAt(0) || "?"}
                </div>
              </div>
              <div className="flex-grow bg-gray-50 dark:bg-gray-800/50 rounded-2xl p-4 border border-gray-100 dark:border-gray-700/50">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white text-sm">
                    {comment.author?.full_name || "Unknown"}
                  </h4>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {new Date(comment.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-gray-700 dark:text-gray-300 text-sm whitespace-pre-wrap">
                  {comment.content}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
