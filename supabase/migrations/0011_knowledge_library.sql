-- Create knowledge_categories table
CREATE TABLE knowledge_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create knowledge_topics table
CREATE TABLE knowledge_topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID NOT NULL REFERENCES knowledge_categories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  display_order INTEGER DEFAULT 0,
  status TEXT DEFAULT 'draft' CHECK (status IN ('published', 'draft')),
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  visibility TEXT DEFAULT 'public',
  estimated_reading_time INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create knowledge_resources table
CREATE TABLE knowledge_resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id UUID NOT NULL REFERENCES knowledge_topics(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  resource_type TEXT NOT NULL,
  url TEXT NOT NULL,
  image_url TEXT,
  estimated_reading_time INTEGER,
  difficulty TEXT,
  language TEXT,
  tags TEXT[],
  author TEXT,
  publication_date DATE,
  notes TEXT,
  priority INTEGER DEFAULT 0,
  display_order INTEGER DEFAULT 0,
  visibility TEXT DEFAULT 'public',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Set up Row Level Security (RLS)
ALTER TABLE knowledge_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_resources ENABLE ROW LEVEL SECURITY;

-- Policies for knowledge_categories
CREATE POLICY "Categories are viewable by everyone."
  ON knowledge_categories FOR SELECT
  USING (true);

CREATE POLICY "Categories are insertable by admins."
  ON knowledge_categories FOR INSERT
  WITH CHECK (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );

CREATE POLICY "Categories are updatable by admins."
  ON knowledge_categories FOR UPDATE
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );

CREATE POLICY "Categories are deletable by admins."
  ON knowledge_categories FOR DELETE
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );

-- Policies for knowledge_topics
CREATE POLICY "Published topics are viewable by everyone."
  ON knowledge_topics FOR SELECT
  USING (
    status = 'published' OR 
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );

CREATE POLICY "Topics are insertable by admins."
  ON knowledge_topics FOR INSERT
  WITH CHECK (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );

CREATE POLICY "Topics are updatable by admins."
  ON knowledge_topics FOR UPDATE
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );

CREATE POLICY "Topics are deletable by admins."
  ON knowledge_topics FOR DELETE
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );

-- Policies for knowledge_resources
CREATE POLICY "Resources in published topics are viewable by everyone."
  ON knowledge_resources FOR SELECT
  USING (
    (SELECT status FROM knowledge_topics WHERE id = knowledge_resources.topic_id) = 'published' OR 
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );

CREATE POLICY "Resources are insertable by admins."
  ON knowledge_resources FOR INSERT
  WITH CHECK (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );

CREATE POLICY "Resources are updatable by admins."
  ON knowledge_resources FOR UPDATE
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );

CREATE POLICY "Resources are deletable by admins."
  ON knowledge_resources FOR DELETE
  USING (
    auth.uid() IN (
      SELECT id FROM profiles WHERE role IN ('super_admin', 'admin', 'owner')
    )
  );
