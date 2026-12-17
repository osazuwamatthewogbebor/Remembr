import { chunkText } from "./embed";
import { storeChunks, ensureRagTable } from "./retrieve";

const KNOWLEDGE_BASE = [
  {
    id: "cope-tip-1",
    content: `Communication Tip: Avoid "Do you remember?"
Asking an amnesia patient if they remember something highlights their cognitive deficits and can trigger embarrassment, failure, or anger. Supply facts directly. Say: "Look, here is your grandson Chidi" instead of "Do you know who this is?"
Motivation: Supply memories gently instead of quizzing them.`,
    metadata: { category: "communication", source: "cope_guide", tags: ["memory", "communication", "dementia"] }
  },
  {
    id: "cope-tip-2",
    content: `Self-Care Tip: Embrace the '5-Minute Breather'
Caring for a loved one is highly demanding. When the pressure mounts, step away into another room, place your hand on your heart, and take 5 slow, deep belly breaths. Your peace of mind is vital.
Motivation: You cannot pour from an empty cup. Self-care is a duty.`,
    metadata: { category: "self-care", source: "cope_guide", tags: ["caregiver", "stress", "breathing"] }
  },
  {
    id: "cope-tip-3",
    content: `Communication Tip: The rule of 'Agree & Redirect'
If they insist on a false belief (e.g. they want to go to their old childhood home), do not correct them or argue. Validate the emotion ("I hear you, you miss Enugu") and redirect ("Let's drink some cold water and talk about the old days first").
Motivation: Connection and calm are more important than cold facts.`,
    metadata: { category: "communication", source: "cope_guide", tags: ["validation", "redirection", "dementia"] }
  },
  {
    id: "cope-tip-4",
    content: `Routine Tip: Establish strong sensory anchors
Familiar sounds, old songs (like highlife or gospel tracks), and familiar voices trigger a feeling of peace even when specific memories are missing. Use your recorded voice notes for alarms so they always hear a loving relative's voice.
Motivation: Love operates on emotional frequencies that memory cannot erase.`,
    metadata: { category: "routine", source: "cope_guide", tags: ["sensory", "voice", "music", "anchors"] }
  },
  {
    id: "cope-tip-5",
    content: `Coping Tip: Build joy in the present moment
Long-term plans and old memories might fade, but the emotional quality of the 'now' is fully alive. A warm hug, a shared laugh over food, or a relaxing shoulder rub creates a chemical residue of happiness that lingers long after they forget why.
Motivation: Every beautiful moment is completely real, even if forgotten tomorrow.`,
    metadata: { category: "coping", source: "cope_guide", tags: ["joy", "present", "emotional"] }
  },
  {
    id: "cope-tip-6",
    content: `Communication Tip: Use short, single-step tasks
Asking complex questions ("Do you want to bath first or eat, or should we go see the neighbor?") overwhelms cognitive processing. Break instructions down: "Here is your warm lunch. Let's eat together."
Motivation: Keep instructions focused, simple, and encouraging.`,
    metadata: { category: "communication", source: "cope_guide", tags: ["instructions", "simplicity", "cognitive"] }
  },
  {
    id: "cope-tip-7",
    content: `Self-Care Tip: Assemble your family circle
Don't bear the load alone. Use the Family tab to register more relatives, upload their pictures, and record voice notes. Let them call in and help maintain the patient's comforting social network.
Motivation: It takes a village. Sharing the care is sharing the love.`,
    metadata: { category: "self-care", source: "cope_guide", tags: ["family", "support", "network"] }
  },
  {
    id: "sos-scenario-1",
    content: `SOS Scenario: Patient asks for their mother (who passed away long ago)
DON'T: Don't argue or break the news harshly: "Mama, your mother died 30 years ago! Don't you remember?" (This causes panic and grief all over again).
DO: Acknowledge the love, validate their feelings, and redirect: "You loved your mother very much, she was a beautiful soul. Let's look at this photo book or prepare our favorite soup together."
REASON: People with amnesia feel emotions fully. Arguments cause acute grief; gentle redirection protects their peace.`,
    metadata: { category: "sos", source: "sos_scenarios", tags: ["grief", "deceased", "validation"] }
  },
  {
    id: "sos-scenario-2",
    content: `SOS Scenario: Patient refuses to take critical medication
DON'T: Don't raise your voice or force them: "You must take this pill now, the doctor said so!" (Causes paranoia and stubborn refusal).
DO: Make it a collaborative, pleasant activity: "Mama, here is our special herbal tea and vitamin to keep your bones strong. Let's drink together so we can go for a nice walk."
REASON: A soft, reassuring approach reduces resistance. Frame it as a beneficial treat rather than a command.`,
    metadata: { category: "sos", source: "sos_scenarios", tags: ["medication", "refusal", "collaboration"] }
  },
  {
    id: "sos-scenario-3",
    content: `SOS Scenario: Patient is anxious and keeps asking: "Where am I?"
DON'T: Don't show annoyance: "I've told you ten times, you are in your daughter's house in Surulere!" (Makes them feel stupid and unsafe).
DO: Use extreme warmth and touch: "You are completely safe right here with me, Amaka, your daughter who loves you. We are in our warm living room. Let's hold hands."
REASON: They are asking because they feel terrified. Repeat the answer with absolute calmness and a gentle hug to soothe the amygdala.`,
    metadata: { category: "sos", source: "sos_scenarios", tags: ["anxiety", "disorientation", "reassurance"] }
  },
  {
    id: "nigeria-emergency",
    content: `Nigeria Emergency Numbers:
- National Emergency: 112 or 199
- Lagos State Emergency: 767 or 112
- Federal Road Safety Corps (FRSC): 122
- Police: 199 or 112
- Ambulance (Lagos): 0800-225-5322 (0800-CALL-LAS)
- LASEMA (Lagos State Emergency Management): 0800-225-5322
- NEMA (National Emergency Management Agency): 0800-225-5322`,
    metadata: { category: "emergency", source: "nigeria_contacts", tags: ["nigeria", "emergency", "phone", "lagos"] }
  },
  {
    id: "medication-guidance",
    content: `Medication Safety for Elderly with Memory Loss:
- Always use a pill organizer with day/time compartments
- Set alarms with recorded voice notes for each dose
- Keep a medication log with time, dose, and any side effects
- Never mix medications without doctor/pharmacist approval
- Store medications in original containers with labels visible
- Common interactions: Blood pressure meds + diuretics = dehydration risk; Anticholinergics worsen confusion
- If dose missed: Don't double up, take next scheduled dose
- Emergency signs: Severe dizziness, fainting, confusion, rash, difficulty breathing`,
    metadata: { category: "medical", source: "medication_guide", tags: ["medication", "safety", "elderly", "interactions"] }
  },
  {
    id: "nigeria-cultural-care",
    content: `Cultural Care Considerations for Nigerian Elders:
- Respect titles: "Mama," "Papa," "Uncle," "Aunty" - never use first name only
- Food preferences: Swallow (eba, amala, fufu) with soup; rice dishes; porridge
- Language: Use Pidgin, Yoruba, Igbo, Hausa as appropriate for comfort
- Family hierarchy: Decisions often involve eldest child or family head
- Spiritual: Prayer, gospel music, church attendance important for many
- Traditional remedies: May use herbs (bitter leaf, scent leaf, uziza) - document and discuss with doctor
- Social: Visiting, storytelling, proverb-sharing maintains cognitive engagement`,
    metadata: { category: "cultural", source: "nigeria_cultural", tags: ["nigeria", "culture", "elderly", "communication"] }
  }
];

async function ingestKnowledgeBase() {
  console.log("Ensuring RAG table exists...");
  await ensureRagTable();
  
  console.log("Chunking knowledge base...");
  const allChunks: Array<{ content: string; metadata: Record<string, any> }> = [];
  
  for (const item of KNOWLEDGE_BASE) {
    const chunks = chunkText(item.content, 500, 50);
    for (let i = 0; i < chunks.length; i++) {
      allChunks.push({
        content: chunks[i],
        metadata: {
          ...item.metadata,
          source_id: item.id,
          chunk_index: i,
          total_chunks: chunks.length,
        },
      });
    }
  }
  
  console.log(`Created ${allChunks.length} chunks from ${KNOWLEDGE_BASE.length} documents`);
  
  console.log("Storing chunks in Supabase...");
  const ids = await storeChunks(allChunks);
  
  console.log(`Successfully stored ${ids.length} chunks`);
  console.log("Ingestion complete!");
}

ingestKnowledgeBase().catch(console.error);