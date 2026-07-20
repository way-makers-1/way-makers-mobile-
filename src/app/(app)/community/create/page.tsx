"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import CreatePostForm from "@/components/community/CreatePostForm";
import { CommunityService } from "@/lib/services/community-service";
import type { CommunityCategory } from "@/lib/types";
import { Loader2 } from "lucide-react";

export default function CreatePostPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [categories, setCategories] = useState<CommunityCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await CommunityService.getCategories();
        setCategories(data);
      } catch (err) {
        console.error("Failed to fetch categories:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCategories();
  }, []);

  const handleSubmit = async (data: { title: string; content: string; category_id: string }) => {
    if (!user) throw new Error("Must be logged in to post");
    
    await CommunityService.createPost({
      ...data,
      author_id: user.id,
    });
    
    // Redirect back to community page on success
    router.push("/community");
  };

  const handleCancel = () => {
    router.push("/community");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Create Post"
        description="Share a new idea or start a discussion."
        breadcrumbs={[
          { label: "Community", href: "/community" },
          { label: "Create" }
        ]}
      />

      {isLoading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="animate-spin text-blue-500" size={32} />
        </div>
      ) : (
        <CreatePostForm
          categories={categories}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
