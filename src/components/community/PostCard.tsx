"use client";

import React, { useState } from "react";
import { MessageSquare, ThumbsUp, Bookmark, MoreHorizontal, ShieldAlert, Pin, Archive } from "lucide-react";
import type { CommunityPost } from "@/lib/types";

interface PostCardProps {
  post: CommunityPost;
  currentUserId?: string;
  onLike?: (postId: string) => void;
  onBookmark?: (postId: string) => void;
  onDelete?: (postId: string) => void;
  onClick?: (postId: string) => void;
}

export default function PostCard({
  post,
  currentUserId,
  onLike,
  onBookmark,
  onDelete,
  onClick,
}: PostCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isAuthor = currentUserId === post.author_id;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick?.(post.id);
    }
  };

  return (
    <article
      className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm hover:shadow-md transition-shadow focus-within:ring-2 focus-within:ring-blue-500 relative"
      aria-labelledby={`post-title-${post.id}`}
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold" aria-hidden="true">
            {post.author?.full_name?.charAt(0) || "?"}
          </div>
          <div>
            <p className="font-semibold text-gray-900 dark:text-white leading-tight">
              {post.author?.full_name || "Unknown Author"}
            </p>
            <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mt-1 space-x-2 rtl:space-x-reverse">
              <span>{new Date(post.created_at).toLocaleDateString()}</span>
              {post.category && (
                <>
                  <span>•</span>
                  <span className="flex items-center text-blue-600 dark:text-blue-400 font-medium">
                    {post.category.name}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Action Menu */}
        {isAuthor && (
          <div className="relative">
            <button
              type="button"
              className="p-2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Post options"
              aria-expanded={menuOpen}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(!menuOpen);
              }}
            >
              <MoreHorizontal size={20} />
            </button>
            {menuOpen && (
              <div
                className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg border border-gray-200 dark:border-gray-700 z-10"
                role="menu"
                onBlur={() => setTimeout(() => setMenuOpen(false), 200)}
              >
                <div className="py-1">
                  <button
                    className="flex w-full items-center px-4 py-2 text-sm text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700 focus:bg-gray-100 focus:outline-none"
                    role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm("Are you sure you want to delete this post?")) {
                        onDelete?.(post.id);
                      }
                      setMenuOpen(false);
                    }}
                  >
                    <ShieldAlert size={16} className="mr-2" />
                    Delete Post
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div
        className="cursor-pointer outline-none"
        tabIndex={0}
        onClick={() => onClick?.(post.id)}
        onKeyDown={handleKeyDown}
      >
        <h3 id={`post-title-${post.id}`} className="text-lg font-bold text-gray-900 dark:text-white mb-2 flex items-center">
          {post.is_pinned && <Pin size={16} className="text-blue-500 mr-2" aria-label="Pinned post" />}
          {post.is_archived && <Archive size={16} className="text-orange-500 mr-2" aria-label="Archived post" />}
          {post.title}
        </h3>
        <p className="text-gray-600 dark:text-gray-300 line-clamp-3">
          {post.content}
        </p>
      </div>

      <div className="flex items-center mt-4 space-x-6 rtl:space-x-reverse text-gray-500 dark:text-gray-400">
        <button
          type="button"
          className="flex items-center hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none focus:text-blue-600 rounded p-1"
          aria-label={`Like post, ${post.likes_count} likes`}
          onClick={(e) => {
            e.stopPropagation();
            onLike?.(post.id);
          }}
        >
          <ThumbsUp size={18} className="mr-1.5" />
          <span className="font-medium">{post.likes_count}</span>
        </button>

        <button
          type="button"
          className="flex items-center hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none focus:text-blue-600 rounded p-1"
          aria-label={`Comments, ${post.comments_count} comments`}
          onClick={(e) => {
            e.stopPropagation();
            onClick?.(post.id);
          }}
        >
          <MessageSquare size={18} className="mr-1.5" />
          <span className="font-medium">{post.comments_count}</span>
        </button>

        <button
          type="button"
          className="flex items-center hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none focus:text-blue-600 ml-auto p-1"
          aria-label="Bookmark post"
          onClick={(e) => {
            e.stopPropagation();
            onBookmark?.(post.id);
          }}
        >
          <Bookmark size={18} />
        </button>
      </div>
    </article>
  );
}
