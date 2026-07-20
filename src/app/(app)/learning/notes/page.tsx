"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { SearchIcon } from "@/components/ui/Icon";
import type { CourseNote, Course } from "@/lib/types";

interface NoteWithCourse extends CourseNote {
  course_title: string;
}

export default function MyLearningNotes() {
  const { user } = useAuth();
  const [notes, setNotes] = useState<NoteWithCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchNotesAndCourses();
  }, []);

  const fetchNotesAndCourses = async () => {
    setLoading(true);
    try {
      const [notesRes, coursesRes] = await Promise.all([
        fetch("/api/learning/notes"),
        fetch("/api/marketplace")
      ]);
      
      let allNotes: CourseNote[] = [];
      let allCourses: Course[] = [];

      if (notesRes.ok) {
        const d = await notesRes.json();
        allNotes = d.notes || [];
      }
      if (coursesRes.ok) {
        const d = await coursesRes.json();
        allCourses = d.courses || [];
      }

      const mapped: NoteWithCourse[] = allNotes.map(n => ({
        ...n,
        course_title: allCourses.find(c => c.id === n.course_id)?.title || "Unknown Course"
      }));

      setNotes(mapped);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredNotes = notes.filter(n => 
    n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.course_title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group notes by course
  const groupedNotes = filteredNotes.reduce((acc, note) => {
    if (!acc[note.course_title]) acc[note.course_title] = [];
    acc[note.course_title].push(note);
    return acc;
  }, {} as Record<string, NoteWithCourse[]>);

  if (loading) return <div className="p-10 text-center text-ink-subtle">Loading your notes...</div>;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="text-start">
        <h2 className="text-2xl font-bold text-ink">My Learning Notes</h2>
        <p className="mt-1 text-ink-muted">A central journal for all your course notes, highlights, and summaries.</p>
      </div>

      <div className="relative text-start">
        <SearchIcon size={18} className="absolute top-1/2 start-3 -translate-y-1/2 text-ink-subtle" />
        <Input
          label="Search"
          type="search"
          placeholder="Search all notes..."
          className="ps-10"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {Object.keys(groupedNotes).length === 0 ? (
        <div className="p-10 text-center border border-dashed rounded-xl border-surface-border text-ink-subtle">
          No notes found. Create notes inside your courses!
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedNotes).map(([courseTitle, courseNotes]) => (
            <div key={courseTitle} className="space-y-4">
              <h3 className="font-bold text-lg text-ink border-b border-surface-border pb-2 text-start">
                {courseTitle} <Badge tone="neutral" className="ms-2">{courseNotes.length} notes</Badge>
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {courseNotes.map(note => (
                  <Card key={note.id} className="text-start hover:border-brand/40 transition-colors">
                    <CardBody className="p-4 flex flex-col justify-between h-full">
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-bold text-md text-ink">{note.title}</h4>
                          {note.is_bookmarked && <span className="text-brand">🔖</span>}
                        </div>
                        <p className="text-sm text-ink-muted whitespace-pre-wrap">{note.content}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-surface-border/50 text-xs text-ink-subtle flex justify-between">
                        <span>Created: {new Date(note.created_at).toLocaleDateString()}</span>
                        {note.updated_at !== note.created_at && (
                          <span>Edited: {new Date(note.updated_at).toLocaleDateString()}</span>
                        )}
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
