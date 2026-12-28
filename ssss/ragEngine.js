const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall',
  'should', 'can', 'could', 'may', 'might', 'must', 'to', 'of', 'in',
  'for', 'on', 'with', 'at', 'by', 'from', 'about', 'as', 'into', 'like',
  'through', 'after', 'over', 'between', 'out', 'against', 'during',
  'without', 'before', 'under', 'around', 'among', 'and', 'or', 'but',
  'if', 'because', 'until', 'while', 'this', 'that', 'these', 'those',
  'i', 'me', 'my', 'we', 'our', 'you', 'your', 'it', 'its', 'they',
  'them', 'their', 'what', 'which', 'who', 'whom', 'when', 'where',
  'why', 'how', 'please', 'tell', 'give', 'explain', 'show', 'know',
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function normalize(text) {
  return String(text || '').toLowerCase().trim();
}

export function extractMemoryIntent(message) {
  const trimmed = String(message || '').trim();
  const patterns = [
    /^remember(?:\s+that)?\s+(.+)/i,
    /^please remember(?:\s+that)?\s+(.+)/i,
    /^save(?:\s+this)?\s+to\s+memory[:\s]+(.+)/i,
    /^my name is\s+([a-z][a-z\s'-]{0,40})/i,
    /^call me\s+([a-z][a-z\s'-]{0,30})/i,
  ];

  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match && match[1]) {
      const value = match[1].replace(/[.!?]+$/, '').trim();
      if (value.length >= 2) {
        const isName = /my name is|call me/i.test(regex.source);
        return {
          label: isName ? 'User Name' : 'Saved Note',
          value: isName ? `The user's name is ${value}.` : value,
        };
      }
    }
  }
  return null;
}

export function searchKnowledge(query, knowledgeEntries = [], limit = 3) {
  if (!knowledgeEntries.length) return [];

  const qNorm = normalize(query);
  const queryTokens = tokenize(query);

  if (!queryTokens.length && !qNorm) return [];

  const docCount = knowledgeEntries.length;
  const df = new Map();

  const preparedDocs = knowledgeEntries.map((entry) => {
    const titleTokens = tokenize(entry.title);
    const categoryTokens = tokenize(entry.category);
    const tagTokens = tokenize((entry.tags || []).join(' '));
    const bodyTokens = tokenize(entry.content);
    const allTokens = new Set([...titleTokens, ...categoryTokens, ...tagTokens, ...bodyTokens]);

    for (const token of allTokens) {
      df.set(token, (df.get(token) || 0) + 1);
    }

    return { entry, titleTokens, categoryTokens, tagTokens, bodyTokens };
  });

  const scored = preparedDocs.map(({ entry, titleTokens, categoryTokens, tagTokens, bodyTokens }) => {
    let score = 0;

    const titleNorm = normalize(entry.title);
    const contentNorm = normalize(entry.content);
    const tagsNorm = normalize((entry.tags || []).join(' '));

    if (qNorm.length >= 3 && titleNorm.includes(qNorm)) score += 6;
    if (qNorm.length >= 4 && contentNorm.includes(qNorm)) score += 3.5;

    for (const qToken of queryTokens) {
      const idf = Math.log(1 + (docCount + 1) / ((df.get(qToken) || 0) + 1));

      if (titleTokens.includes(qToken)) score += 3.0 * idf;
      if (tagTokens.includes(qToken)) score += 2.4 * idf;
      if (categoryTokens.includes(qToken)) score += 1.6 * idf;

      const bodyMatches = bodyTokens.filter((t) => t === qToken).length;
      if (bodyMatches > 0) {
        score += Math.min(bodyMatches, 4) * 1.1 * idf;
      } else if (qToken.length >= 4 && (titleNorm.includes(qToken) || tagsNorm.includes(qToken) || contentNorm.includes(qToken))) {
        score += 0.9 * idf;
      }
    }

    return { entry, score: Number(score.toFixed(3)) };
  });

  return scored
    .filter((item) => item.score >= 0.9)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function buildLocalFriendlyReply({ message, matches, activeMemories, memorySaved }) {
  const lower = normalize(message);
  const nameMemory = activeMemories.find((m) => /name is/i.test(m.value) || /user name/i.test(m.label));
  const userNameMatch = nameMemory?.value.match(/name is\s+([^.]+)/i);
  const greetingName = userNameMatch ? `, ${userNameMatch[1].trim()}` : '';

  if (memorySaved) {
    return `Got it${greetingName}! I saved that to my memory: "${memorySaved.value}" I'll keep that in mind during our chats, and you can edit or turn it off anytime in the Memory Bank tab.`;
  }

  if (/^(hi|hello|hey|good morning|good afternoon|good evening|namaste)\b/i.test(lower) && lower.split(/\s+/).length <= 5) {
    return `Hello${greetingName}! I'm happy to help. You can ask me anything from your custom database, add new facts in the Database tab, or say "Remember that..." if you'd like me to keep a note for next time.`;
  }

  if (/^(thanks|thank you|thx|awesome|great)\b/i.test(lower) && lower.split(/\s+/).length <= 6) {
    return `You're very welcome${greetingName}! Let me know anytime you'd like to explore another topic from your database.`;
  }

  if (!matches.length) {
    return `I looked through your custom database${greetingName}, but I couldn't find an exact match for "${message.trim()}". Try adding a quick entry in the Custom Database tab, and I'll be able to answer it right away in plain language!`;
  }

  const wantsShort = activeMemories.some((m) => /short|brief|concise/i.test(m.value));
  const primary = matches[0].entry;

  if (wantsShort) {
    const firstSentence = primary.content.split(/(?<=[.!?])\s+/)[0] || primary.content;
    return `Here's the quick answer${greetingName}: ${firstSentence}`;
  }

  let reply = `Great question${greetingName}! Based on "${primary.title}", here's the simple explanation:\n\n${primary.content}`;

  if (matches.length > 1) {
    const secondary = matches[1].entry;
    const summarySentence = secondary.content.split(/(?<=[.!?])\s+/)[0] || secondary.content;
    reply += `\n\nHelpful extra note from "${secondary.title}": ${summarySentence}`;
  }

  return reply;
}
