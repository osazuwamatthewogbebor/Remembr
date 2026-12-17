# Remembr UI Fixes + ReAct SOS + RAG Integration Plan

## 1. ReminderManager UI Fixes

### Current Issues
- Bottom row: Voice toggle (left), Edit/Delete (right) - too cramped
- Icons too small (8-10px) vs mic (11px)
- Toggle placement at bottom-left feels disconnected from time display
- Left/right alignment inconsistent

### Desired Layout
```
┌─────────────────────────────────────────────────────────┐
│ [Icon]  Task Title                          [Mic] [Badge]│
│         ⏰ 08:00 AM                                        │
│         ┌─────────────────────────────┐                   │
│         │ [TTS] [Recorded]            │  ← Toggle UNDER time│
│         └─────────────────────────────┘                   │
│                                              [Edit][Delete]│
└─────────────────────────────────────────────────────────┘
```

### Changes
1. Move voice toggle **under the time** (left-aligned, spanning available width)
2. Right-align Edit/Delete buttons on same row
3. Increase bottom icon sizes: 10-12px (vs mic 11px)
4. Increase spacing: `gap-2`, `p-2` for buttons
5. Left-align title/time, right-align mic/status
6. Add `px-2` padding to card for breathing room

### Files
- `src/components/caregiver/ReminderManager.tsx`

---

## 2. ReAct Loop for SOS Handling Flow

### Current SOS Flow
Patient clicks "Get Help" → `handleTriggerHelp` → POST `/api/state/alert` → caregiver gets notification

### Proposed ReAct Loop (Reasoning + Acting)
```
┌─────────────────────────────────────────────────────────────┐
│ 1. OBSERVE: SOS triggered + location + patient context     │
│ 2. REASON: Analyze urgency, location, time, patient history │
│ 3. ACT: Choose response (alert contacts, call emergency,   │
│         book ride, send nudge, log only)                   │
│ 4. REFLECT: Log decision, notify caregiver with reasoning  │
│ 5. LOOP: If unresolved > X min → escalate                   │
└─────────────────────────────────────────────────────────────┘
```

### Implementation Options

**Option A: Server-side ReAct (recommended)**
- New endpoint: `POST /api/sos/analyze`
- Uses LLM to reason about response
- Returns structured action plan
- Caregiver can approve/modify

**Option B: Client-side with server tools**
- Frontend calls `/api/sos/analyze` with context
- Gets back: `actions: [{type, params, reasoning}]`
- Caregiver dashboard shows "SOS Response Plan" for approval

### Context for Reasoning
- Patient location (GPS + geofence)
- Time of day / medication schedule
- Active alerts history
- Caregiver availability
- Nearby hospitals / contacts
- Ride history

### Files
- New: `server/routes/sos.ts` or extend `server/routes/state.ts`
- New: `server/agents/sosAgent.ts` (LLM reasoning)
- Frontend: `src/hooks/useSOS.ts` or extend `useReminders.ts`

---

## 3. RAG Integration Points

### Where RAG Adds Value

| Feature | RAG Use Case | Data Source |
|---------|-------------|-------------|
| **Caregiver Tips** | Retrieve relevant coping strategies | `COPE_GUIDE_TIPS` + custom docs |
| **SOS Reasoning** | Medical protocols, emergency procedures | First aid guides, local emergency numbers |
| **Daily Wisdom** | Personalized encouragement | Caregiver journals, patient history |
| **Voice Journal Analysis** | Detect distress patterns | Past journals + sentiment analysis |
| **Medication Guidance** | Drug interactions, dosing | Medical references (if available) |
| **Identity Anchor** | Personalized reassurance scripts | Patient biography, family stories |

### Architecture Options

**Option A: Local Vector Store (Recommended for free tier)**
- Use `sqlite-vec` or `faiss-node` with local embeddings
- Store in `data/rag/` directory
- Embed with `sentence-transformers` via Python microservice or ONNX

**Option B: Supabase pgvector**
- Enable `pgvector` extension on Supabase
- Store embeddings in `rag_chunks` table
- Query via RPC

**Option C: External API (not recommended for free tier)**
- Pinecone, Weaviate, etc. - costs money

### Implementation Steps
1. Add `rag.ts` with embedding + retrieval functions
2. Create ingestion script for docs/guides
3. Add RAG to wisdom endpoint
4. Add RAG to SOS reasoning agent
5. Add RAG to voice journal analysis

### Files
- New: `server/rag/embed.ts`, `server/rag/retrieve.ts`
- New: `server/rag/ingest.ts` (script)
- Modify: `server/routes/wisdom.ts`, `server/routes/state.ts` (SOS)
- New: `data/rag/` directory for docs

---

## Decision Questions

### UI Fixes
1. **Toggle placement**: Under time (left-aligned) vs bottom-left? → **Under time**
2. **Icon sizes**: Bottom icons 10px or 12px? → **11px** (match mic)
3. **Spacing**: `gap-2` or `gap-3`? → **gap-2**

### ReAct SOS
4. **Server vs Client ReAct?** → **Server-side** (more reliable, can use tools)
5. **Escalation policy?** → After 5 min unresolved → auto-call emergency contact
6. **Caregiver approval required?** → Yes for ride/emergency calls; no for logging

### RAG
7. **Vector store?** → **Supabase pgvector** (already have Supabase, free tier supports it)
8. **Embedding model?** → `text-embedding-3-small` (OpenAI) or local `all-MiniLM-L6-v2`
9. **Initial corpus?** → COPE_GUIDE_TIPS + Nigerian first aid guide + medication refs

---

## Implementation Order
1. UI fixes (immediate, low risk)
2. RAG infrastructure (foundation)
3. RAG + Wisdom integration
4. ReAct SOS agent
5. SOS + RAG integration

---

## Open Questions for User
- [ ] Confirm toggle placement: under time vs bottom-left
- [ ] Confirm ReAct: server-side with LLM reasoning?
- [ ] Confirm RAG: Supabase pgvector + local embeddings?
- [ ] Any existing docs to ingest for RAG?
- [ ] Escalation timeout: 5 minutes?