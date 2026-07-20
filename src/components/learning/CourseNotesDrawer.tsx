import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import type { CourseNote } from "@/lib/types";

export function CourseNotesDrawer({ courseId }: { courseId: string }) {
  const [notes, setNotes] = useState<CourseNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [currentNote, setCurrentNote] = useState<{ id?: string, title: string, content: string }>({ title: "", content: "" });
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchNotes();
  }, [courseId]);

  const fetchNotes = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/learning/notes?courseId=${courseId}`);
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || []);
      }
    } catch (err) {
      console.error("Failed to fetch notes", err);
    } finally {
      setLoading(false);
    }
  };

  const saveNote = async () => {
    if (!currentNote.content) return;
    try {
      if (currentNote.id) {
        await fetch("/api/learning/notes", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note_id: currentNote.id, title: currentNote.title, content: currentNote.content })
        });
      } else {
        await fetch("/api/learning/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ course_id: courseId, title: currentNote.title, content: currentNote.content })
        });
      }
      setIsEditing(false);
      setCurrentNote({ title: "", content: "" });
      fetchNotes();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteNote = async (id: string) => {
    if (!confirm("Delete this note?")) return;
    try {
      await fetch(`/api/learning/notes?noteId=${id}`, { method: "DELETE" });
      fetchNotes();
    } catch (err) {
      console.error(err);
    }
  };

  const toggleBookmark = async (note: CourseNote) => {
    try {
      await fetch("/api/learning/notes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note_id: note.id, is_bookmarked: !note.is_bookmarked })
      });
      fetchNotes();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredNotes = notes.filter(n => n.title.toLowerCase().includes(searchQuery.toLowerCase()) || n.content.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="mt-4 border-t border-surface-border pt-4">
      <div className="flex justify-between items-center mb-4">
        <h4 className="font-bold text-ink">My Course Notes</h4>
        <Button size="sm" variant="outline" onClick={() => { setIsEditing(true); setCurrentNote({ title: "", content: "" }); }}>+ New Note</Button>
      </div>

      {isEditing ? (
        <div className="space-y-3 bg-surface border border-surface-border p-3 rounded-lg">
          <Input 
            label="Title"
            placeholder="Note Title" 
            value={currentNote.title} 
            onChange={(e) => setCurrentNote({ ...currentNote, title: e.target.value })} 
          />
          <Textarea 
            label="Content"
            placeholder="Write your note here... (Markdown supported)" 
            rows={4}
            value={currentNote.content}
            onChange={(e) => setCurrentNote({ ...currentNote, content: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
            <Button size="sm" variant="primary" onClick={saveNote}>Save Note</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <Input 
            label="Search Notes"
            placeholder="Search notes..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {loading ? (
            <p className="text-xs text-ink-subtle">Loading notes...</p>
          ) : filteredNotes.length === 0 ? (
            <p className="text-xs text-ink-subtle">No notes found. Create one!</p>
          ) : (
            <div className="grid gap-3 max-h-60 overflow-y-auto pr-1">
              {filteredNotes.map(note => (
                <div key={note.id} className="bg-surface border border-surface-border p-3 rounded-lg group">
                  <div className="flex justify-between items-start mb-1">
                    <h5 className="font-bold text-sm text-ink">{note.title}</h5>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => toggleBookmark(note)} className={`text-xs ${note.is_bookmarked ? 'text-brand' : 'text-ink-subtle'}`}>🔖</button>
                      <button onClick={() => { setIsEditing(true); setCurrentNote(note); }} className="text-xs text-ink-subtle">✏️</button>
                      <button onClick={() => deleteNote(note.id)} className="text-xs text-danger">🗑️</button>
                    </div>
                  </div>
                  <p className="text-xs text-ink-muted whitespace-pre-wrap">{note.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
