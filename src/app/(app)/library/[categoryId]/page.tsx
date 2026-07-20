"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getKnowledgeTopics, getKnowledgeCategoryById } from "@/lib/data/library";
import type { KnowledgeTopic, KnowledgeCategory } from "@/lib/types";
import { useAuth } from "@/components/providers/AuthProvider";

export default function CategoryTopicsPage() {
  const { categoryId } = useParams() as { categoryId: string };
  const router = useRouter();
  
  const [category, setCategory] = useState<KnowledgeCategory | null>(null);
  const [topics, setTopics] = useState<KnowledgeTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "super_admin" || user?.role === "owner";

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const [fetchedCategory, fetchedTopics] = await Promise.all([
        getKnowledgeCategoryById(categoryId),
        getKnowledgeTopics(categoryId)
      ]);
      
      if (!fetchedCategory) {
        // If category not found, go back to library
        router.push("/library");
        return;
      }
      
      setCategory(fetchedCategory);
      setTopics(fetchedTopics);
      setLoading(false);
    }
    
    if (categoryId) {
      loadData();
    }
  }, [categoryId, router]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-2xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 rounded-2xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!category) return null;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <PageHeader
          title={category.name}
          description={category.description || "Browse topics in this category."}
          actions={
            <div className="flex items-center gap-3">
              <Link href="/library" className="text-sm font-medium text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 mr-4">
                &larr; Back to Library
              </Link>
              {isAdmin && (
                <Link href="/admin/library">
                  <Button>Manage Library</Button>
                </Link>
              )}
            </div>
          }
        />
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Topics</h2>
        {topics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {topics.map((topic) => (
              <Link key={topic.id} href={`/library/topics/${topic.id}`}>
                <Card className="h-full hover:shadow-lg transition-all hover:-translate-y-1 cursor-pointer border-brand-100 dark:border-brand-900/30 overflow-hidden flex flex-col group">
                  {topic.thumbnail_url && (
                    <div className="h-32 w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                      <img 
                        src={topic.thumbnail_url} 
                        alt={topic.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                      />
                    </div>
                  )}
                  <CardHeader title={
                    <h3 className="font-semibold text-lg text-brand-900 dark:text-brand-50 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                      {topic.title}
                    </h3>
                  } />
                  <CardBody className="flex-1">
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 line-clamp-3">
                      {topic.description || "No description provided."}
                    </p>
                    {topic.estimated_reading_time && (
                      <div className="mt-4 flex items-center text-xs text-neutral-500">
                        <span className="font-medium">{topic.estimated_reading_time} min read</span>
                      </div>
                    )}
                  </CardBody>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-neutral-500 bg-neutral-50 dark:bg-neutral-900/50 p-8 text-center rounded-xl border border-neutral-200 dark:border-neutral-800">
            No topics available in this category yet.
          </p>
        )}
      </div>
    </div>
  );
}
