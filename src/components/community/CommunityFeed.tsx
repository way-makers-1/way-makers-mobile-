"use client";

import React, { useState, useMemo } from "react";
import PostCard from "./PostCard";
import type { CommunityPost, CommunityCategory } from "@/lib/types";
import { Search, Filter, Plus } from "lucide-react";
import Link from "next/link";

interface CommunityFeedProps {
  posts: CommunityPost[];
  categories: CommunityCategory[];
  currentUserId?: string;
  onLike?: (postId: string) => void;
  onBookmark?: (postId: string) => void;
  onDelete?: (postId: string) => void;
  onPostClick?: (postId: string) => void;
}

export default function CommunityFeed({
  posts,
  categories,
  currentUserId,
  onLike,
  onBookmark,
  onDelete,
  onPostClick,
}: CommunityFeedProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"newest" | "popular">("newest");

  // Client-side filtering and sorting
  const filteredPosts = useMemo(() => {
    let result = [...posts];

    // Filter by category
    if (selectedCategory !== "all") {
      result = result.filter((p) => p.category_id === selectedCategory);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q)
      );
    }

    // Sort (pinned posts first, then selected sort)
    result.sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;

      if (sortBy === "popular") {
        return b.likes_count + b.comments_count - (a.likes_count + a.comments_count);
      }
      
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return result;
  }, [posts, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="w-full">
      {/* Top Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        
        {/* Search */}
        <div className="relative w-full sm:w-1/3">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            <Search size={18} />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            placeholder="Search discussions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search posts"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center space-x-3 rtl:space-x-reverse w-full sm:w-auto">
          <div className="flex items-center space-x-2 rtl:space-x-reverse bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2">
            <Filter size={16} className="text-gray-500 dark:text-gray-400" />
            <select
              className="bg-transparent border-none text-sm text-gray-700 dark:text-gray-300 focus:ring-0 cursor-pointer outline-none"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <select
            className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none cursor-pointer"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "newest" | "popular")}
            aria-label="Sort posts"
          >
            <option value="newest">Newest</option>
            <option value="popular">Most Popular</option>
          </select>
          
          <Link
            href="/community/create"
            className="hidden sm:flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors focus:ring-2 focus:ring-blue-500 focus:outline-none"
            aria-label="Create Post"
          >
            <Plus size={18} className="mr-1.5" /> Create
          </Link>
        </div>
      </div>

      {/* Feed List */}
      <div className="space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center shadow-sm">
            <div className="mx-auto w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
              <Search className="text-gray-400 dark:text-gray-500" size={28} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">No posts found</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              We couldn't find any discussions matching your criteria.
            </p>
            <Link
              href="/community/create"
              className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors"
            >
              Start a new discussion
            </Link>
          </div>
        ) : (
          filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={currentUserId}
              onLike={onLike}
              onBookmark={onBookmark}
              onDelete={onDelete}
              onClick={onPostClick}
            />
          ))
        )}
      </div>
      
      {/* Mobile Floating Action Button */}
      <Link
        href="/community/create"
        className="sm:hidden fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-blue-700 hover:shadow-xl transition-all focus:ring-4 focus:ring-blue-300 z-50"
        aria-label="Create Post"
      >
        <Plus size={24} />
      </Link>
    </div>
  );
}
