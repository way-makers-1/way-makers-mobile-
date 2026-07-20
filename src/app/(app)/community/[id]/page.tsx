"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import CommentSection from "@/components/community/CommentSection";
import { CommunityService } from "@/lib/services/community-service";
import type { CommunityPost, CommunityComment } from "@/lib/types";
import { Loader2, ArrowLeft, ThumbsUp, MessageSquare, Bookmark } from "lucide-react";
import Link from "next/link";

export default function PostDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  
  const postId = params.id as string;
  
  const [post, setPost] = useState<CommunityPost | null>(null);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setIsLoading(true);
        const [fetchedPost, fetchedComments] = await Promise.all([
          CommunityService.getPostById(postId),
          CommunityService.getComments(postId),
        ]);
        
        if (!fetchedPost) {
          setError("Post not found.");
        } else {
          setPost(fetchedPost);
          setComments(fetchedComments);
        }
      } catch (err: unknown) {
        setError((err as Error).message || "Failed to load post");
      } finally {
        setIsLoading(false);
      }
    };
    
    if (postId) fetchDetails();
  }, [postId]);

  const handleAddComment = async (content: string) => {
    if (!user) throw new Error("Must be logged in to comment");
    
    const newComment = await CommunityService.addComment({
      post_id: postId,
      author_id: user.id,
      content,
    });
    
    setComments(prev => [...prev, newComment]);
    if (post) {
      setPost({ ...post, comments_count: post.comments_count + 1 });
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="animate-spin text-blue-500" size={32} />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <Link href="/community" className="inline-flex items-center text-blue-600 hover:underline mb-6">
          <ArrowLeft size={16} className="mr-2" /> Back to Community
        </Link>
        <div className="p-6 bg-red-50 text-red-800 rounded-lg">
          {error || "Post not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="mb-4">
        <Link href="/community" className="inline-flex items-center text-gray-500 hover:text-blue-600 transition-colors">
          <ArrowLeft size={16} className="mr-1.5" /> Back to Community
        </Link>
      </div>

      <article className="bg-white dark:bg-gray-800 rounded-xl p-6 md:p-8 border border-gray-200 dark:border-gray-700 shadow-sm" aria-labelledby="post-title">
        <div className="flex items-center space-x-4 rtl:space-x-reverse mb-6">
          <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold text-lg" aria-hidden="true">
            {post.author?.full_name?.charAt(0) || "?"}
          </div>
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white text-lg">
              {post.author?.full_name || "Unknown Author"}
            </h2>
            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 space-x-2 rtl:space-x-reverse">
              <span>{new Date(post.created_at).toLocaleDateString()}</span>
              {post.category && (
                <>
                  <span>•</span>
                  <span className="text-blue-600 dark:text-blue-400 font-medium">
                    {post.category.name}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <h1 id="post-title" className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">
          {post.title}
        </h1>

        <div className="prose dark:prose-invert max-w-none text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
          {post.content}
        </div>

        <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-700 flex items-center space-x-6 rtl:space-x-reverse">
          <button className="flex items-center text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            <ThumbsUp size={20} className="mr-2" />
            <span className="font-medium">{post.likes_count}</span>
          </button>
          
          <div className="flex items-center text-gray-500">
            <MessageSquare size={20} className="mr-2" />
            <span className="font-medium">{post.comments_count}</span>
          </div>

          <button className="flex items-center text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors ml-auto">
            <Bookmark size={20} className="mr-2" />
            <span className="font-medium">Save</span>
          </button>
        </div>
      </article>

      <CommentSection
        comments={comments}
        currentUserId={user?.id}
        onAddComment={handleAddComment}
      />
    </div>
  );
}
