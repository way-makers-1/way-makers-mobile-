"use client";

import React, { useState } from "react";
import { CommunityCategory } from "@/lib/types";
import { Loader2 } from "lucide-react";

interface CreatePostFormProps {
  categories: CommunityCategory[];
  onSubmit: (data: { title: string; content: string; category_id: string }) => Promise<void>;
  onCancel: () => void;
}

export default function CreatePostForm({ categories, onSubmit, onCancel }: CreatePostFormProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || !categoryId) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      await onSubmit({ title, content, category_id: categoryId });
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to create post. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm" aria-label="Create new post">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Create a New Post</h2>

      {error && (
        <div className="mb-4 p-4 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-800 dark:text-red-400" role="alert">
          {error}
        </div>
      )}

      <div className="mb-4">
        <label htmlFor="post-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Title <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="post-title"
          className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-gray-900 dark:text-white"
          placeholder="What's on your mind?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          aria-required="true"
        />
      </div>

      <div className="mb-4">
        <label htmlFor="post-category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Category <span className="text-red-500">*</span>
        </label>
        <select
          id="post-category"
          className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-gray-900 dark:text-white"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          required
          aria-required="true"
        >
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.icon} {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-6">
        <label htmlFor="post-content" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Content <span className="text-red-500">*</span>
        </label>
        <textarea
          id="post-content"
          rows={6}
          className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-gray-900 dark:text-white resize-y"
          placeholder="Share your thoughts, ask a question, or start a discussion..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
          aria-required="true"
        />
        <div className="text-right mt-1">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {content.length} characters
          </span>
        </div>
      </div>

      <div className="flex justify-end space-x-3 rtl:space-x-reverse">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-2 focus:ring-gray-200 outline-none transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || !title.trim() || !content.trim()}
          className="flex items-center px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 outline-none transition-colors disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
              Publishing...
            </>
          ) : (
            "Publish Post"
          )}
        </button>
      </div>
    </form>
  );
}
