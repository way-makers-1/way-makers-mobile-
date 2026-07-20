"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { AccessibleSelect } from "@/components/ui/AccessibleSelect";
import { Modal } from "@/components/ui/Modal";
import { 
  getKnowledgeCategories, createKnowledgeCategory, updateKnowledgeCategory, deleteKnowledgeCategory,
  getKnowledgeTopics, createKnowledgeTopic, updateKnowledgeTopic, deleteKnowledgeTopic,
  getKnowledgeResources, createKnowledgeResource, updateKnowledgeResource, deleteKnowledgeResource
} from "@/lib/data/library";
import type { KnowledgeCategory, KnowledgeTopic, KnowledgeResource } from "@/lib/types";

export default function LibraryAdminPage() {
  const { user } = useAuth();
  
  const [activeTab, setActiveTab] = useState<"categories" | "topics" | "resources">("categories");
  
  // Data States
  const [categories, setCategories] = useState<KnowledgeCategory[]>([]);
  const [topics, setTopics] = useState<KnowledgeTopic[]>([]);
  const [resources, setResources] = useState<KnowledgeResource[]>([]);
  
  // Selection States for Topics/Resources
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [selectedTopicId, setSelectedTopicId] = useState<string>("");

  // Modal States
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  
  // Form States
  const [currentCategory, setCurrentCategory] = useState<Partial<KnowledgeCategory>>({});
  const [currentTopic, setCurrentTopic] = useState<Partial<KnowledgeTopic>>({});
  const [currentResource, setCurrentResource] = useState<Partial<KnowledgeResource>>({});

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (activeTab === "topics" || activeTab === "resources") {
      loadTopics();
    }
  }, [activeTab, selectedCategoryId]);

  useEffect(() => {
    if (activeTab === "resources" && selectedTopicId) {
      loadResources();
    }
  }, [activeTab, selectedTopicId]);

  const loadCategories = async () => {
    const data = await getKnowledgeCategories();
    setCategories(data);
    if (data.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(data[0].id);
    }
  };

  const loadTopics = async () => {
    // Pass publicOnly=false to fetch drafts as well
    const data = await getKnowledgeTopics(selectedCategoryId || undefined, false);
    setTopics(data);
    if (data.length > 0 && !selectedTopicId) {
      setSelectedTopicId(data[0].id);
    }
  };

  const loadResources = async () => {
    if (!selectedTopicId) return;
    const data = await getKnowledgeResources(selectedTopicId);
    setResources(data);
  };

  // ----------------------------------------------------
  // Category Handlers
  // ----------------------------------------------------
  const handleSaveCategory = async () => {
    if (!currentCategory.name) return alert("Name is required");
    
    if (currentCategory.id) {
      const success = await updateKnowledgeCategory(currentCategory.id, currentCategory);
      if (success) alert("Category updated");
    } else {
      const cat = await createKnowledgeCategory({ ...currentCategory, display_order: currentCategory.display_order || 0 });
      if (cat) alert("Category created");
    }
    
    setIsCategoryModalOpen(false);
    setCurrentCategory({});
    loadCategories();
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Are you sure? This will delete all topics and resources inside it.")) return;
    const success = await deleteKnowledgeCategory(id);
    if (success) {
      alert("Category deleted");
      loadCategories();
    }
  };

  // ----------------------------------------------------
  // Topic Handlers
  // ----------------------------------------------------
  const handleSaveTopic = async () => {
    if (!currentTopic.title || !currentTopic.category_id) return alert("Title and Category are required");
    
    if (currentTopic.id) {
      const success = await updateKnowledgeTopic(currentTopic.id, currentTopic);
      if (success) alert("Topic updated");
    } else {
      const t = await createKnowledgeTopic({ 
        ...currentTopic, 
        author_id: user?.id,
        status: currentTopic.status || "draft",
        visibility: currentTopic.visibility || "public",
        display_order: currentTopic.display_order || 0
      });
      if (t) alert("Topic created");
    }
    
    setIsTopicModalOpen(false);
    setCurrentTopic({});
    loadTopics();
  };

  const handleDeleteTopic = async (id: string) => {
    if (!confirm("Are you sure? This will delete all resources inside it.")) return;
    const success = await deleteKnowledgeTopic(id);
    if (success) {
      alert("Topic deleted");
      loadTopics();
    }
  };

  // ----------------------------------------------------
  // Resource Handlers
  // ----------------------------------------------------
  const handleSaveResource = async () => {
    if (!currentResource.title || !currentResource.url || !currentResource.topic_id || !currentResource.resource_type) {
      return alert("Title, URL, Topic, and Type are required");
    }
    
    if (currentResource.id) {
      const success = await updateKnowledgeResource(currentResource.id, currentResource);
      if (success) alert("Resource updated");
    } else {
      const r = await createKnowledgeResource({ 
        ...currentResource,
        visibility: currentResource.visibility || "public",
        display_order: currentResource.display_order || 0,
        priority: currentResource.priority || 0
      });
      if (r) alert("Resource created");
    }
    
    setIsResourceModalOpen(false);
    setCurrentResource({});
    loadResources();
  };

  const handleDeleteResource = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    const success = await deleteKnowledgeResource(id);
    if (success) {
      alert("Resource deleted");
      loadResources();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Knowledge Library Admin"
        description="Manage categories, topics, and resources in the knowledge library."
      />

      <div className="flex border-b border-neutral-200 dark:border-neutral-800">
        {(["categories", "topics", "resources"] as const).map((tab) => (
          <button
            type="button"
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === tab
                ? "border-brand-500 text-brand-600 dark:text-brand-400"
                : "border-transparent text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* -------------------- CATEGORIES TAB -------------------- */}
      {activeTab === "categories" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Categories</h2>
            <Button onClick={() => { setCurrentCategory({}); setIsCategoryModalOpen(true); }}>
              Add Category
            </Button>
          </div>
          
          <div className="grid grid-cols-1 gap-4">
            {categories.map(cat => (
              <Card key={cat.id}>
                <CardBody className="flex justify-between items-center p-4">
                  <div>
                    <h3 className="font-semibold text-lg">{cat.name}</h3>
                    <p className="text-sm text-neutral-500">{cat.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setCurrentCategory(cat); setIsCategoryModalOpen(true); }}>
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDeleteCategory(cat.id)} className="text-red-500 border-red-200">
                      Delete
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ))}
            {categories.length === 0 && <p className="text-neutral-500">No categories found.</p>}
          </div>
        </div>
      )}

      {/* -------------------- TOPICS TAB -------------------- */}
      {activeTab === "topics" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Topics</h2>
            <Button onClick={() => { setCurrentTopic({ category_id: selectedCategoryId }); setIsTopicModalOpen(true); }}>
              Add Topic
            </Button>
          </div>

          <div className="max-w-xs">
            <AccessibleSelect
              aria-label="Filter by Category"
              options={[{ value: "", label: "All Categories" }, ...categories.map(c => ({ value: c.id, label: c.name }))]}
              value={selectedCategoryId}
              onChange={setSelectedCategoryId}
            />
          </div>
          
          <div className="grid grid-cols-1 gap-4">
            {topics.map(topic => (
              <Card key={topic.id}>
                <CardBody className="flex justify-between items-center p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg">{topic.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${topic.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {topic.status}
                      </span>
                    </div>
                    <p className="text-sm text-neutral-500">{topic.category?.name} &bull; {topic.estimated_reading_time} min read</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setCurrentTopic(topic); setIsTopicModalOpen(true); }}>
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDeleteTopic(topic.id)} className="text-red-500 border-red-200">
                      Delete
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ))}
            {topics.length === 0 && <p className="text-neutral-500">No topics found.</p>}
          </div>
        </div>
      )}

      {/* -------------------- RESOURCES TAB -------------------- */}
      {activeTab === "resources" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Resources</h2>
            <Button onClick={() => { setCurrentResource({ topic_id: selectedTopicId }); setIsResourceModalOpen(true); }}>
              Add Resource
            </Button>
          </div>

          <div className="flex gap-4 max-w-lg">
            <div className="flex-1">
              <AccessibleSelect
                aria-label="Category"
                options={[{ value: "", label: "Select Category..." }, ...categories.map(c => ({ value: c.id, label: c.name }))]}
                value={selectedCategoryId}
                onChange={setSelectedCategoryId}
              />
            </div>
            <div className="flex-1">
              <AccessibleSelect
                aria-label="Topic"
                options={[{ value: "", label: "Select Topic..." }, ...topics.filter(t => !selectedCategoryId || t.category_id === selectedCategoryId).map(t => ({ value: t.id, label: t.title }))]}
                value={selectedTopicId}
                onChange={setSelectedTopicId}
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 gap-4">
            {resources.map(res => (
              <Card key={res.id}>
                <CardBody className="flex justify-between items-center p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg">{res.title}</h3>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 border border-neutral-200">
                        {res.resource_type}
                      </span>
                    </div>
                    <p className="text-sm text-neutral-500 line-clamp-1">{res.url}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setCurrentResource(res); setIsResourceModalOpen(true); }}>
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDeleteResource(res.id)} className="text-red-500 border-red-200">
                      Delete
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ))}
            {resources.length === 0 && <p className="text-neutral-500">No resources found for the selected topic.</p>}
          </div>
        </div>
      )}

      {/* -------------------- MODALS -------------------- */}
      
      {/* Category Modal */}
      <Modal open={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} title={currentCategory.id ? "Edit Category" : "Add Category"}>
        <div className="space-y-4">
          <Input label="Name" value={currentCategory.name || ""} onChange={e => setCurrentCategory({...currentCategory, name: e.target.value})} />
          <Textarea label="Description" value={currentCategory.description || ""} onChange={e => setCurrentCategory({...currentCategory, description: e.target.value})} />
          <Input label="Display Order" type="number" value={currentCategory.display_order || 0} onChange={e => setCurrentCategory({...currentCategory, display_order: parseInt(e.target.value)})} />
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setIsCategoryModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveCategory}>Save</Button>
          </div>
        </div>
      </Modal>

      {/* Topic Modal */}
      <Modal open={isTopicModalOpen} onClose={() => setIsTopicModalOpen(false)} title={currentTopic.id ? "Edit Topic" : "Add Topic"}>
        <div className="space-y-4">
          <AccessibleSelect
            aria-label="Category"
            options={categories.map(c => ({ value: c.id, label: c.name }))}
            value={currentTopic.category_id || ""}
            onChange={val => setCurrentTopic({...currentTopic, category_id: val})}
          />
          <Input label="Title" value={currentTopic.title || ""} onChange={e => setCurrentTopic({...currentTopic, title: e.target.value})} />
          <Textarea label="Description" value={currentTopic.description || ""} onChange={e => setCurrentTopic({...currentTopic, description: e.target.value})} />
          <Input label="Thumbnail URL" value={currentTopic.thumbnail_url || ""} onChange={e => setCurrentTopic({...currentTopic, thumbnail_url: e.target.value})} />
          <div className="grid grid-cols-2 gap-4">
            <AccessibleSelect
              aria-label="Status"
              options={[{value: "draft", label: "Draft"}, {value: "published", label: "Published"}]}
              value={currentTopic.status || "draft"}
              onChange={val => setCurrentTopic({...currentTopic, status: val as "draft" | "published"})}
            />
            <Input label="Reading Time (min)" type="number" value={currentTopic.estimated_reading_time || ""} onChange={e => setCurrentTopic({...currentTopic, estimated_reading_time: parseInt(e.target.value)})} />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setIsTopicModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveTopic}>Save</Button>
          </div>
        </div>
      </Modal>

      {/* Resource Modal */}
      <Modal open={isResourceModalOpen} onClose={() => setIsResourceModalOpen(false)} title={currentResource.id ? "Edit Resource" : "Add Resource"}>
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          <AccessibleSelect
            aria-label="Topic"
            options={topics.map(t => ({ value: t.id, label: t.title }))}
            value={currentResource.topic_id || ""}
            onChange={val => setCurrentResource({...currentResource, topic_id: val})}
          />
          <Input label="Title" value={currentResource.title || ""} onChange={e => setCurrentResource({...currentResource, title: e.target.value})} />
          <Input label="Resource URL (Original Link)" value={currentResource.url || ""} onChange={e => setCurrentResource({...currentResource, url: e.target.value})} />
          <Textarea label="Description" value={currentResource.description || ""} onChange={e => setCurrentResource({...currentResource, description: e.target.value})} />
          
          <div className="grid grid-cols-2 gap-4">
            <AccessibleSelect
              aria-label="Resource Type"
              options={[
                "Article", "Book", "PDF", "Official Documentation", "Research Paper", 
                "YouTube Video", "Playlist", "GitHub Repository", "Course", 
                "Case Study", "External Website", "Template", "Tool", "Guide"
              ].map(t => ({ value: t, label: t }))}
              value={currentResource.resource_type || "Article"}
              onChange={val => setCurrentResource({...currentResource, resource_type: val})}
            />
            <AccessibleSelect
              aria-label="Difficulty"
              options={[{value: "", label: "None"}, {value: "Beginner", label: "Beginner"}, {value: "Intermediate", label: "Intermediate"}, {value: "Advanced", label: "Advanced"}]}
              value={currentResource.difficulty || ""}
              onChange={val => setCurrentResource({...currentResource, difficulty: val})}
            />
            <Input label="Language" placeholder="e.g. English, Arabic" value={currentResource.language || ""} onChange={e => setCurrentResource({...currentResource, language: e.target.value})} />
            <Input label="Reading Time (min)" type="number" value={currentResource.estimated_reading_time || ""} onChange={e => setCurrentResource({...currentResource, estimated_reading_time: parseInt(e.target.value)})} />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setIsResourceModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveResource}>Save</Button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
