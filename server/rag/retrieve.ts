import { getSupabase } from "../db";
import { generateEmbedding } from "./embed";

export interface RagChunk {
  id: string;
  content: string;
  metadata: Record<string, any>;
  embedding?: number[];
  similarity?: number;
}

export interface RagSearchResult {
  chunks: RagChunk[];
  query: string;
}

const RAG_TABLE = "rag_chunks";

export async function ensureRagTable(): Promise<void> {
  const supabase = getSupabase();
  
  const { error } = await supabase.rpc("create_rag_table_if_not_exists");
  
  if (error) {
    console.warn("RAG table check (may need manual creation):", error.message);
  }
}

export async function storeChunks(
  chunks: Omit<RagChunk, "id" | "similarity">[],
  userId?: string
): Promise<string[]> {
  const supabase = getSupabase();
  const ids: string[] = [];
  
  for (const chunk of chunks) {
    const embedding = await generateEmbedding(chunk.content);
    
    const { data, error } = await supabase
      .from(RAG_TABLE)
      .upsert({
        content: chunk.content,
        metadata: { ...chunk.metadata, user_id: userId || null },
        embedding: `[${embedding.join(",")}]`,
      }, { onConflict: "id" })
      .select("id")
      .single();
    
    if (error) {
      console.error("Failed to store chunk:", error);
      continue;
    }
    if (data?.id) ids.push(data.id);
  }
  
  return ids;
}

export async function searchRag(
  query: string,
  options: {
    topK?: number;
    threshold?: number;
    userId?: string;
    filter?: Record<string, any>;
  } = {}
): Promise<RagSearchResult> {
  const { topK = 5, threshold = 0.65, userId, filter } = options;
  
  const supabase = getSupabase();
  const queryEmbedding = await generateEmbedding(query);
  const embeddingStr = `[${queryEmbedding.join(",")}]`;
  
  const filterMetadata = filter ? { ...filter, ...(userId ? { user_id: userId } : {}) } : (userId ? { user_id: userId } : {});
  
  const { data, error } = await supabase.rpc("search_rag_chunks", {
    query_embedding: embeddingStr,
    match_threshold: threshold,
    match_count: topK,
    filter_metadata: filterMetadata,
  });
  
  if (error) {
    console.warn("RPC search failed, falling back to JS:", error.message);
    return fallbackSearch(query, options);
  }
  
  const chunks: RagChunk[] = (data || []).map(row => ({
    id: row.id,
    content: row.content,
    metadata: row.metadata || {},
    similarity: row.similarity,
  }));
  
  return { chunks, query };
}

async function fallbackSearch(
  query: string,
  options: {
    topK?: number;
    threshold?: number;
    userId?: string;
    filter?: Record<string, any>;
  }
): Promise<RagSearchResult> {
  const { topK = 5, threshold = 0.65, userId, filter } = options;
  
  const supabase = getSupabase();
  const queryEmbedding = await generateEmbedding(query);
  
  let queryBuilder = supabase
    .from(RAG_TABLE)
    .select("id, content, metadata, embedding");
  
  if (userId) {
    queryBuilder = queryBuilder.eq("metadata->>user_id", userId);
  }
  
  if (filter) {
    for (const [key, value] of Object.entries(filter)) {
      queryBuilder = queryBuilder.eq(`metadata->>${key}`, value);
    }
  }
  
  const { data, error } = await queryBuilder;
  
  if (error) {
    console.error("RAG search failed:", error);
    return { chunks: [], query };
  }
  
  if (!data || data.length === 0) {
    return { chunks: [], query };
  }
  
  const { cosineSimilarity } = await import("./embed");
  
  const chunks: RagChunk[] = data.map(row => ({
    id: row.id,
    content: row.content,
    metadata: row.metadata || {},
    embedding: parseEmbedding(row.embedding),
  }));
  
  const scored = chunks
    .map(chunk => ({
      ...chunk,
      similarity: chunk.embedding ? cosineSimilarity(queryEmbedding, chunk.embedding) : 0,
    }))
    .filter(c => c.similarity && c.similarity >= threshold)
    .sort((a, b) => (b.similarity || 0) - (a.similarity || 0))
    .slice(0, topK);
  
  return { chunks: scored, query };
}

function parseEmbedding(embedding: string | number[] | null): number[] {
  if (!embedding) return [];
  if (Array.isArray(embedding)) return embedding;
  
  try {
    const cleaned = embedding.replace(/[\[\]]/g, "");
    return cleaned.split(",").map(s => parseFloat(s.trim()));
  } catch {
    return [];
  }
}

export async function deleteChunksByUserId(userId: string): Promise<void> {
  const supabase = getSupabase();
  await supabase.rpc("delete_rag_chunks_by_user", { user_id: userId });
}