"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { AccessibleSelect } from "@/components/ui/AccessibleSelect";
import { getKnowledgeTopicById, getKnowledgeResources } from "@/lib/data/library";
import type { KnowledgeTopic, KnowledgeResource } from "@/lib/types";
import { useAuth } from "@/components/providers/AuthProvider";

export default function TopicDetailsPage() {
  const { topicId } = useParams() as { topicId: string };
  const router = useRouter();
  
  const [topic, setTopic] = useState<KnowledgeTopic | null>(null);
  const [resources, setResources] = useState<KnowledgeResource[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [typeFilter, setTypeFilter] = useState("All");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "super_admin" || user?.role === "owner";

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const [fetchedTopic, fetchedResources] = await Promise.all([
        getKnowledgeTopicById(topicId),
        getKnowledgeResources(topicId)
      ]);
      
      if (!fetchedTopic) {
        router.push("/library");
        return;
      }
      
      setTopic(fetchedTopic);
      setResources(fetchedResources);
      setLoading(false);
    }
    
    if (topicId) {
      loadData();
    }
  }, [topicId, router]);

  const uniqueTypes = useMemo(() => ["All", ...Array.from(new Set(resources.map(r => r.resource_type)))], [resources]);
  const uniqueDifficulties = useMemo(() => ["All", ...Array.from(new Set(resources.map(r => r.difficulty).filter(Boolean))) as string[]], [resources]);

  const filteredResources = useMemo(() => {
    return resources.filter(res => {
      const matchType = typeFilter === "All" || res.resource_type === typeFilter;
      const matchDiff = difficultyFilter === "All" || res.difficulty === difficultyFilter;
      return matchType && matchDiff;
    });
  }, [resources, typeFilter, difficultyFilter]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 rounded-2xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 rounded-2xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!topic) return null;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <PageHeader
          title={topic.title}
          description={topic.description || "Explore resources in this topic."}
          actions={
            <div className="flex items-center gap-3">
              <Link href={`/library/${topic.category_id}`} className="text-sm font-medium text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 mr-4">
                &larr; Back to Category
              </Link>
              {isAdmin && (
                <Link href="/admin/library">
                  <Button>Manage Library</Button>
                </Link>
              )}
            </div>
          }
        />
        <div className="flex gap-4 mt-2">
          <span className="text-sm text-neutral-500 font-medium">
            {resources.length} {resources.length === 1 ? 'Resource' : 'Resources'}
          </span>
          {topic.estimated_reading_time && (
            <span className="text-sm text-neutral-500 font-medium">
              &bull; ~{topic.estimated_reading_time} min total reading time
            </span>
          )}
        </div>
      </div>

      {resources.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-4 bg-neutral-50 dark:bg-neutral-900/50 p-4 rounded-xl border border-neutral-200 dark:border-neutral-800">
          <div className="w-full sm:w-48">
            <AccessibleSelect
              aria-label="Resource Type"
              options={uniqueTypes.map(t => ({ value: t, label: t }))}
              value={typeFilter}
              onChange={setTypeFilter}
            />
          </div>
          {uniqueDifficulties.length > 1 && (
            <div className="w-full sm:w-48">
              <AccessibleSelect
                aria-label="Difficulty"
                options={uniqueDifficulties.map(d => ({ value: d, label: d }))}
                value={difficultyFilter}
                onChange={setDifficultyFilter}
              />
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">
        {filteredResources.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredResources.map((resource) => (
              <Card key={resource.id} className="h-full flex flex-col hover:shadow-lg transition-shadow group border-neutral-200 dark:border-neutral-800">
                <CardHeader title={
                  <div className="flex flex-col gap-1">
                    <h3 className="font-semibold text-lg line-clamp-2">{resource.title}</h3>
                    <div className="flex flex-wrap gap-2 text-xs text-neutral-500 mt-2">
                      <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300 border border-brand-100 dark:border-brand-800">
                        {resource.resource_type}
                      </span>
                      {resource.difficulty && (
                        <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                          {resource.difficulty}
                        </span>
                      )}
                      {resource.language && (
                        <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                          {resource.language}
                        </span>
                      )}
                    </div>
                  </div>
                } />
                <CardBody className="flex-1 flex flex-col">
                  <p className="text-sm text-neutral-600 dark:text-neutral-400 line-clamp-3 mb-4 flex-1">
                    {resource.description || "No description provided."}
                  </p>
                  
                  {resource.estimated_reading_time && (
                    <p className="text-xs text-neutral-500 mb-4 font-medium">
                      Est. time: {resource.estimated_reading_time} min
                    </p>
                  )}

                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto w-full inline-flex justify-center items-center px-4 py-2 text-sm font-medium rounded-lg text-white bg-brand-600 hover:bg-brand-700 dark:bg-brand-600 dark:hover:bg-brand-500 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500"
                  >
                    Open Resource
                  </a>
                </CardBody>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-neutral-500 bg-neutral-50 dark:bg-neutral-900/50 p-8 text-center rounded-xl border border-neutral-200 dark:border-neutral-800">
            {resources.length > 0 
              ? "No resources match your filters." 
              : "No resources available for this topic yet."}
          </p>
        )}
      </div>
    </div>
  );
}
