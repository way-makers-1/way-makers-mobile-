import { createClient } from "@/lib/supabase/client";
import type { KnowledgeCategory, KnowledgeTopic, KnowledgeResource } from "@/lib/types";

// ==============================
// Categories
// ==============================

export async function getKnowledgeCategories(): Promise<KnowledgeCategory[]> {
  const supabase = createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("knowledge_categories")
    .select("*")
    .order("display_order", { ascending: true });

  if (error) {
    console.error("Error fetching categories:", error);
    return [];
  }
  return data as KnowledgeCategory[];
}

export async function getKnowledgeCategoryById(id: string): Promise<KnowledgeCategory | null> {
  const supabase = createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("knowledge_categories")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching category:", error);
    return null;
  }
  return data as KnowledgeCategory;
}

export async function createKnowledgeCategory(category: Partial<KnowledgeCategory>): Promise<KnowledgeCategory | null> {
  const supabase = createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("knowledge_categories")
    .insert([category])
    .select()
    .single();

  if (error) {
    console.error("Error creating category:", error);
    return null;
  }
  return data as KnowledgeCategory;
}

export async function updateKnowledgeCategory(id: string, updates: Partial<KnowledgeCategory>): Promise<boolean> {
  const supabase = createClient();
  if (!supabase) return false;

  const { error } = await supabase
    .from("knowledge_categories")
    .update(updates)
    .eq("id", id);

  if (error) {
    console.error("Error updating category:", error);
    return false;
  }
  return true;
}

export async function deleteKnowledgeCategory(id: string): Promise<boolean> {
  const supabase = createClient();
  if (!supabase) return false;

  const { error } = await supabase
    .from("knowledge_categories")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting category:", error);
    return false;
  }
  return true;
}

// ==============================
// Topics
// ==============================

export async function getKnowledgeTopics(categoryId?: string, publicOnly = true): Promise<KnowledgeTopic[]> {
  const supabase = createClient();
  if (!supabase) return [];

  let query = supabase
    .from("knowledge_topics")
    .select("*, category:knowledge_categories(*)")
    .order("display_order", { ascending: true });

  if (categoryId) {
    query = query.eq("category_id", categoryId);
  }
  if (publicOnly) {
    query = query.eq("status", "published");
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching topics:", error);
    return [];
  }
  return data as KnowledgeTopic[];
}

export async function getKnowledgeTopicById(id: string): Promise<KnowledgeTopic | null> {
  const supabase = createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("knowledge_topics")
    .select("*, category:knowledge_categories(*)")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching topic:", error);
    return null;
  }
  return data as KnowledgeTopic;
}

export async function createKnowledgeTopic(topic: Partial<KnowledgeTopic>): Promise<KnowledgeTopic | null> {
  const supabase = createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("knowledge_topics")
    .insert([topic])
    .select()
    .single();

  if (error) {
    console.error("Error creating topic:", error);
    return null;
  }
  return data as KnowledgeTopic;
}

export async function updateKnowledgeTopic(id: string, updates: Partial<KnowledgeTopic>): Promise<boolean> {
  const supabase = createClient();
  if (!supabase) return false;

  const { error } = await supabase
    .from("knowledge_topics")
    .update(updates)
    .eq("id", id);

  if (error) {
    console.error("Error updating topic:", error);
    return false;
  }
  return true;
}

export async function deleteKnowledgeTopic(id: string): Promise<boolean> {
  const supabase = createClient();
  if (!supabase) return false;

  const { error } = await supabase
    .from("knowledge_topics")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting topic:", error);
    return false;
  }
  return true;
}

// ==============================
// Resources
// ==============================

export async function getKnowledgeResources(topicId: string): Promise<KnowledgeResource[]> {
  const supabase = createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("knowledge_resources")
    .select("*")
    .eq("topic_id", topicId)
    .order("display_order", { ascending: true });

  if (error) {
    console.error("Error fetching resources:", error);
    return [];
  }
  return data as KnowledgeResource[];
}

export async function searchKnowledgeResources(query: string): Promise<KnowledgeResource[]> {
  const supabase = createClient();
  if (!supabase) return [];

  // Very simple search implementation for titles and description
  const { data, error } = await supabase
    .from("knowledge_resources")
    .select("*")
    .or(`title.ilike.%${query}%,description.ilike.%${query}%,tags.cs.{${query}}`)
    .limit(50);

  if (error) {
    console.error("Error searching resources:", error);
    return [];
  }
  return data as KnowledgeResource[];
}

export async function createKnowledgeResource(resource: Partial<KnowledgeResource>): Promise<KnowledgeResource | null> {
  const supabase = createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("knowledge_resources")
    .insert([resource])
    .select()
    .single();

  if (error) {
    console.error("Error creating resource:", error);
    return null;
  }
  return data as KnowledgeResource;
}

export async function updateKnowledgeResource(id: string, updates: Partial<KnowledgeResource>): Promise<boolean> {
  const supabase = createClient();
  if (!supabase) return false;

  const { error } = await supabase
    .from("knowledge_resources")
    .update(updates)
    .eq("id", id);

  if (error) {
    console.error("Error updating resource:", error);
    return false;
  }
  return true;
}

export async function deleteKnowledgeResource(id: string): Promise<boolean> {
  const supabase = createClient();
  if (!supabase) return false;

  const { error } = await supabase
    .from("knowledge_resources")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting resource:", error);
    return false;
  }
  return true;
}
