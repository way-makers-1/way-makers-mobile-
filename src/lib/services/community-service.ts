import { AppError } from "@/lib/utils/error-handler";
import { getNeonClient } from "@/lib/db-sync";
import {
  CommunityCategory,
  CommunityPost,
  CommunityComment,
} from "@/lib/types";
import {
  mockCommunityCategories,
  mockCommunityPosts,
  mockCommunityComments,
  mockUsers,
} from "@/lib/data/mock-data";

/**
 * Service for the Community Module.
 * Falls back to mock data if no database is connected.
 */
export class CommunityService {
  private static useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";

  // --- Categories ---
  static async getCategories(): Promise<CommunityCategory[]> {
    if (this.useMock) {
      return [...mockCommunityCategories].sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
    }
    const neon = await getNeonClient();
    if (!neon) return mockCommunityCategories;
    try {
      const res = await neon.query("SELECT * FROM public.community_categories ORDER BY order_index ASC");
      return res.rows;
    } finally {
      try { await neon.end(); } catch {}
    }
  }

  // --- Posts ---
  static async getPosts(filters?: { category_id?: string; author_id?: string; search?: string }): Promise<CommunityPost[]> {
    if (this.useMock) {
      let posts = [...mockCommunityPosts];
      if (filters?.category_id) {
        posts = posts.filter(p => p.category_id === filters.category_id);
      }
      if (filters?.author_id) {
        posts = posts.filter(p => p.author_id === filters.author_id);
      }
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        posts = posts.filter(p => p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q));
      }
      return posts.map(p => ({
        ...p,
        author: mockUsers.find(u => u.id === p.author_id),
        category: mockCommunityCategories.find(c => c.id === p.category_id)
      })).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    const neon = await getNeonClient();
    if (!neon) return mockCommunityPosts as unknown as CommunityPost[];
    try {
      let query = `
        SELECT p.*, row_to_json(c.*) as category 
        FROM public.community_posts p
        LEFT JOIN public.community_categories c ON p.category_id = c.id
        WHERE 1=1
      `;
      const values: unknown[] = [];
      if (filters?.category_id) {
        values.push(filters.category_id);
        query += ` AND p.category_id = $${values.length}`;
      }
      if (filters?.author_id) {
        values.push(filters.author_id);
        query += ` AND p.author_id = $${values.length}`;
      }
      query += ` ORDER BY p.is_pinned DESC, p.created_at DESC`;

      const res = await neon.query(query, values);
      return res.rows; // Profiles join skipped here for brevity, usually done via Supabase Auth sync
    } finally {
      try { await neon.end(); } catch {}
    }
  }

  static async getPostById(id: string): Promise<CommunityPost | null> {
    if (this.useMock) {
      const post = mockCommunityPosts.find(p => p.id === id);
      if (!post) return null;
      return {
        ...post,
        author: mockUsers.find(u => u.id === post.author_id),
        category: mockCommunityCategories.find(c => c.id === post.category_id)
      };
    }
    const neon = await getNeonClient();
    if (!neon) return mockCommunityPosts.find(p => p.id === id) || null;
    try {
      const res = await neon.query(`
        SELECT p.*, row_to_json(c.*) as category 
        FROM public.community_posts p
        LEFT JOIN public.community_categories c ON p.category_id = c.id
        WHERE p.id = $1
      `, [id]);
      return res.rows[0] || null;
    } finally {
      try { await neon.end(); } catch {}
    }
  }

  static async createPost(data: { title: string; content: string; category_id: string; author_id: string }): Promise<CommunityPost> {
    if (this.useMock) {
      const newPost: CommunityPost = {
        id: `post-${Date.now()}`,
        ...data,
        is_pinned: false,
        is_archived: false,
        view_count: 0,
        likes_count: 0,
        comments_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      mockCommunityPosts.push(newPost);
      return newPost;
    }
    const neon = await getNeonClient();
    if (!neon) throw new AppError("Database unavailable", 500);
    try {
      const res = await neon.query(`
        INSERT INTO public.community_posts (title, content, category_id, author_id)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `, [data.title, data.content, data.category_id, data.author_id]);
      return res.rows[0];
    } finally {
      try { await neon.end(); } catch {}
    }
  }

  // --- Comments ---
  static async getComments(postId: string): Promise<CommunityComment[]> {
    if (this.useMock) {
      return mockCommunityComments
        .filter(c => c.post_id === postId)
        .map(c => ({
          ...c,
          author: mockUsers.find(u => u.id === c.author_id)
        }))
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    }
    const neon = await getNeonClient();
    if (!neon) return [];
    try {
      const res = await neon.query("SELECT * FROM public.community_comments WHERE post_id = $1 ORDER BY created_at ASC", [postId]);
      return res.rows;
    } finally {
      try { await neon.end(); } catch {}
    }
  }

  static async addComment(data: { post_id: string; author_id: string; content: string }): Promise<CommunityComment> {
    if (this.useMock) {
      const newComment: CommunityComment = {
        id: `comment-${Date.now()}`,
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      mockCommunityComments.push(newComment);
      const post = mockCommunityPosts.find(p => p.id === data.post_id);
      if (post) post.comments_count += 1;
      return newComment;
    }
    const neon = await getNeonClient();
    if (!neon) throw new AppError("Database unavailable", 500);
    try {
      const res = await neon.query(`
        INSERT INTO public.community_comments (post_id, author_id, content)
        VALUES ($1, $2, $3)
        RETURNING *
      `, [data.post_id, data.author_id, data.content]);
      
      // Update post comment count
      await neon.query("UPDATE public.community_posts SET comments_count = comments_count + 1 WHERE id = $1", [data.post_id]);
      
      return res.rows[0];
    } finally {
      try { await neon.end(); } catch {}
    }
  }
}
