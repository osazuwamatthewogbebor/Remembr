-- Remembr RAG pgvector Migration
-- Run this in Supabase SQL Editor

-- 1. Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Create RAG chunks table
CREATE TABLE IF NOT EXISTS rag_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  embedding VECTOR(768),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create index for vector similarity search (HNSW for better performance)
CREATE INDEX IF NOT EXISTS rag_chunks_embedding_idx 
ON rag_chunks 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- 4. Create index for metadata filtering
CREATE INDEX IF NOT EXISTS rag_chunks_metadata_idx 
ON rag_chunks 
USING gin (metadata);

-- 5. Create function for hybrid search (vector + metadata filter)
CREATE OR REPLACE FUNCTION search_rag_chunks(
  query_embedding VECTOR(768),
  match_threshold FLOAT DEFAULT 0.65,
  match_count INT DEFAULT 5,
  filter_metadata JSONB DEFAULT '{}'
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  metadata JSONB,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rc.id,
    rc.content,
    rc.metadata,
    1 - (rc.embedding <=> query_embedding) AS similarity
  FROM rag_chunks rc
  WHERE 1 - (rc.embedding <=> query_embedding) > match_threshold
    AND (filter_metadata = '{}' OR rc.metadata @> filter_metadata)
  ORDER BY rc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- 6. Create function to delete chunks by user_id
CREATE OR REPLACE FUNCTION delete_rag_chunks_by_user(user_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM rag_chunks
  WHERE metadata->>'user_id' = user_id;
END;
$$;

-- 7. Grant permissions (adjust for your roles)
GRANT SELECT, INSERT, UPDATE, DELETE ON rag_chunks TO authenticated;
GRANT EXECUTE ON FUNCTION search_rag_chunks TO authenticated;
GRANT EXECUTE ON FUNCTION delete_rag_chunks_by_user TO authenticated;

-- 8. RLS Policies (optional but recommended)
ALTER TABLE rag_chunks ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access their own chunks (or public chunks)
CREATE POLICY "Users can read own chunks" ON rag_chunks
FOR SELECT USING (
  metadata->>'user_id' = auth.uid()::text 
  OR metadata->>'user_id' IS NULL
);

CREATE POLICY "Users can insert own chunks" ON rag_chunks
FOR INSERT WITH CHECK (
  metadata->>'user_id' = auth.uid()::text 
  OR metadata->>'user_id' IS NULL
);

CREATE POLICY "Users can update own chunks" ON rag_chunks
FOR UPDATE USING (
  metadata->>'user_id' = auth.uid()::text 
  OR metadata->>'user_id' IS NULL
);

CREATE POLICY "Users can delete own chunks" ON rag_chunks
FOR DELETE USING (
  metadata->>'user_id' = auth.uid()::text 
  OR metadata->>'user_id' IS NULL
);