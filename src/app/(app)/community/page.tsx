"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useI18n } from "@/components/providers/I18nProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import CommunityFeed from "@/components/community/CommunityFeed";
import { CommunityService } from "@/lib/services/community-service";
import type { CommunityPost, CommunityCategory } from "@/lib/types";
import { Loader2 } from "lucide-react";

export default function CommunityPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [categories, setCategories] = useState<CommunityCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError("");
      const [fetchedCategories, fetchedPosts] = await Promise.all([
        CommunityService.getCategories(),
        CommunityService.getPosts(),
      ]);
      setCategories(fetchedCategories);
      setPosts(fetchedPosts);
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to load community data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLike = async (postId: string) => {
    // In a real implementation, you would call: await CommunityService.toggleLike(postId, user.id);
    // For now, optimistic UI update:
    setPosts(posts.map(p => {
      if (p.id === postId) {
        return { ...p, likes_count: p.likes_count + 1 };
      }
      return p;
    }));
  };

  const handleBookmark = async (postId: string) => {
    // Handle bookmark logic
    alert(`Post ${postId} bookmarked!`);
  };

  const handleDelete = async (postId: string) => {
    try {
      // In a real implementation: await CommunityService.deletePost(postId);
      setPosts(posts.filter(p => p.id !== postId));
    } catch (err) {
      alert("Failed to delete post");
    }
  };

  const handlePostClick = (postId: string) => {
    window.location.href = `/community/${postId}`;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Community"
        description="Connect with peers, share updates, discuss ideas, and engage in the global platform community."
        breadcrumbs={[{ label: "Community" }]}
      />

      {error && (
        <div className="p-4 bg-red-50 text-red-800 rounded-lg">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="animate-spin text-blue-500" size={32} />
        </div>
      ) : (
        <CommunityFeed
          posts={posts}
          categories={categories}
          currentUserId={user?.id}
          onLike={handleLike}
          onBookmark={handleBookmark}
          onDelete={handleDelete}
          onPostClick={handlePostClick}
        />
      )}
    </div>
  );
}
