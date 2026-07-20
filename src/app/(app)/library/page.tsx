"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { SearchIcon } from "@/components/ui/Icon";
import { getKnowledgeCategories, searchKnowledgeResources } from "@/lib/data/library";
import type { KnowledgeCategory, KnowledgeResource } from "@/lib/types";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/Button";

export default function KnowledgeLibraryPage() {
  const [categories, setCategories] = useState<KnowledgeCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<KnowledgeResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "super_admin" || user?.role === "owner";

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const data = await getKnowledgeCategories();
      setCategories(data);
      setLoading(false);
    }
    loadData();
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearching(true);
      const results = await searchKnowledgeResources(searchQuery);
      setSearchResults(results);
      setSearching(false);
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <PageHeader
        title="Knowledge Library"
        description="The central educational knowledge base for Way Makers. Explore topics and resources."
        actions={
          isAdmin && (
            <Link href="/admin/library">
              <Button>Manage Library</Button>
            </Link>
          )
        }
      />

      {/* Search Bar */}
      <div className="relative max-w-2xl">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <SearchIcon className="h-5 w-5 text-neutral-400" />
        </div>
        <Input
          label="Search Library"
          type="search"
          placeholder="Search resources by title, description, or tags..."
          className="pl-10 h-12 text-lg rounded-xl shadow-sm border-neutral-200 dark:border-neutral-800"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {searchQuery.trim() ? (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Search Results</h2>
          {searching ? (
            <p className="text-neutral-500">Searching...</p>
          ) : searchResults.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {searchResults.map((resource) => (
                <Card key={resource.id} className="hover:shadow-md transition-shadow group">
                  <CardHeader title={
                    <div className="flex flex-col gap-1">
                      <h3 className="font-semibold text-lg line-clamp-2">{resource.title}</h3>
                      <div className="flex gap-2 text-xs text-neutral-500 mt-1">
                        <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                          {resource.resource_type}
                        </span>
                        {resource.difficulty && (
                          <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                            {resource.difficulty}
                          </span>
                        )}
                      </div>
                    </div>
                  } />
                  <CardBody>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 line-clamp-3 mb-4">
                      {resource.description || "No description available."}
                    </p>
                    <a
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-sm font-medium text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300"
                    >
                      Open Resource &rarr;
                    </a>
                  </CardBody>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-neutral-500 bg-neutral-50 dark:bg-neutral-900/50 p-8 text-center rounded-xl border border-neutral-200 dark:border-neutral-800">
              No resources found for "{searchQuery}". Try different keywords.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Categories</h2>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-32 rounded-2xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
              ))}
            </div>
          ) : categories.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((category) => (
                <Link key={category.id} href={`/library/${category.id}`}>
                  <Card className="h-full hover:shadow-lg transition-all hover:-translate-y-1 cursor-pointer border-brand-100 dark:border-brand-900/30 group">
                    <CardHeader title={
                      <h3 className="font-semibold text-lg text-brand-900 dark:text-brand-50 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                        {category.name}
                      </h3>
                    } />
                    <CardBody>
                      <p className="text-sm text-neutral-600 dark:text-neutral-400 line-clamp-2">
                        {category.description || `Explore topics related to ${category.name}`}
                      </p>
                    </CardBody>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-neutral-500 bg-neutral-50 dark:bg-neutral-900/50 p-8 text-center rounded-xl border border-neutral-200 dark:border-neutral-800">
              No categories available yet. Admins can create them in the Library Dashboard.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
