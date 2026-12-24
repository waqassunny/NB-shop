/// <reference types="node" />
import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';
import { ALL_CATEGORIES, CATALOG_BOOKS } from '../src/data/catalog.ts';
import { STATIONERY_ITEMS } from '../src/data/stationery.ts';
import type { BookItem } from '../src/types/books.ts';
import { readCatalogSnapshot } from './adminRoutes.ts';

interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
}

interface MatchedBookSummary {
  id: string;
  title: string;
  author: string;
  pricePkr: number;
  category: string;
  availability: string;
}

interface CachedReply {
  reply: string;
  matchedBooks: MatchedBookSummary[];
  expiresAt: number;
  fingerprint: string;
}

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-helium';
const PRIMARY_TIMEOUT_MS = 12_000;
const FALLBACK_TIMEOUT_MS = 12_000;
const CACHE_TTL_MS = 5 * 60_000;
const CACHE_MAX_ENTRIES = 120;

const WHATSAPP_NUMBER = '+92 341 2170973';
const WHATSAPP_LINK = 'https://wa.me/923412170973';
const SHOP_EMAIL = 'naimalenterprices2026@gmail.com';

const responseCache = new Map<string, CachedReply>();

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getAiClient(apiKey: string): GoogleGenAI {
  if (!cachedAiClient || cachedApiKey !== apiKey) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedApiKey = apiKey;
  }
  return cachedAiClient;
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const timeoutErr = new Error(message) as Error & { status?: number; code?: string };
      timeoutErr.status = 504;
      timeoutErr.code = 'CHAT_TIMEOUT';
      reject(timeoutErr);
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function extractInteractionReply(interaction: {
  output_text?: string;
  steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
}): string {
  const direct = interaction.output_text?.trim();
  if (direct) return direct;

  if (Array.isArray(interaction.steps)) {
    const textParts: string[] = [];
    for (let i = interaction.steps.length - 1; i >= 0; i -= 1) {
      const step = interaction.steps[i];
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
            textParts.unshift(block.text.trim());
          }
        }
        if (textParts.length > 0) break;
      }
    }
    return textParts.join('\n').trim();
  }

  return '';
}

function getLiveInventory(): { items: BookItem[]; fingerprint: string } {
  const snapshot = readCatalogSnapshot();
  const removedSet = new Set(snapshot.removedIds);
  const combined = [...snapshot.customItems, ...CATALOG_BOOKS, ...STATIONERY_ITEMS].filter(
    (item) => !removedSet.has(item.id)
  );
  const items = combined.map((item) => {
    const ov = snapshot.overrides[item.id];
    if (!ov) return item;
    return {
      ...item,
      title: typeof ov.title === 'string' && ov.title.trim() ? ov.title : item.title,
      author: typeof ov.author === 'string' && ov.author.trim() ? ov.author : item.author,
      publisher:
        typeof ov.publisher === 'string' && ov.publisher.trim() ? ov.publisher : item.publisher,
      edition: typeof ov.edition === 'string' && ov.edition.trim() ? ov.edition : item.edition,
      isbn: typeof ov.isbn === 'string' && ov.isbn.trim() ? ov.isbn : item.isbn,
      synopsis:
        typeof ov.synopsis === 'string' && ov.synopsis.trim() ? ov.synopsis : item.synopsis,
      availability: ov.availability ?? item.availability,
      pricePkr: typeof ov.pricePkr === 'number' ? ov.pricePkr : item.pricePkr,
      originalPricePkr:
        ov.originalPricePkr === null
          ? undefined
          : typeof ov.originalPricePkr === 'number'
            ? ov.originalPricePkr
            : item.originalPricePkr,
      coverImage:
        ov.coverImage === null
          ? undefined
          : typeof ov.coverImage === 'string'
            ? ov.coverImage
            : item.coverImage,
    };
  });

  const fingerprint = items
    .map((i) => `${i.id}:${i.pricePkr}:${i.availability}:${i.title}`)
    .join('|');
  return { items, fingerprint };
}

function normalizeCacheKey(message: string): string {
  return message.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function getCachedReply(key: string, fingerprint: string): CachedReply | null {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now() || entry.fingerprint !== fingerprint) {
    responseCache.delete(key);
    return null;
  }
  return entry;
}

function setCachedReply(
  key: string,
  fingerprint: string,
  reply: string,
  matchedBooks: MatchedBookSummary[]
): void {
  if (!key || !reply) return;
  if (responseCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, {
    reply,
    matchedBooks,
    expiresAt: Date.now() + CACHE_TTL_MS,
    fingerprint,
  });
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
}

function scoreBookForQuery(book: BookItem, queryLower: string, tokens: string[]): number {
  let score = 0;
  const titleLower = book.title.toLowerCase();
  const authorLower = book.author.toLowerCase();
  const categoryLower = book.category.toLowerCase();
  const publisherLower = book.publisher.toLowerCase();
  const isbnLower = book.isbn.toLowerCase();
  const levelLower = (book.studyLevel ?? '').toLowerCase();

  if (queryLower.includes(titleLower)) score += 15;
  if (isbnLower && queryLower.includes(isbnLower)) score += 15;

  for (const token of tokens) {
    if (token.length < 3 && !['o', 'a', 'ig', 'cs', 'a4'].includes(token)) continue;
    if (titleLower.includes(token)) score += 4;
    if (authorLower.includes(token)) score += 3;
    if (categoryLower.includes(token)) score += 3;
    if (publisherLower.includes(token)) score += 2;
    if (levelLower && levelLower === token) score += 3;
  }

  if (
    (queryLower.includes('o level') || queryLower.includes('olevel') || queryLower.includes('cambridge')) &&
    book.studyLevel === 'olevel'
  ) {
    score += 4;
  }
  if ((queryLower.includes('a level') || queryLower.includes('alevel')) && book.studyLevel === 'alevel') {
    score += 4;
  }
  if (
    (queryLower.includes('child') ||
      queryLower.includes('kids') ||
      queryLower.includes('phonics') ||
      queryLower.includes('age')) &&
    book.studyLevel === 'children'
  ) {
    score += 4;
  }
  if (
    (queryLower.includes('stationery') ||
      queryLower.includes('stationary') ||
      queryLower.includes('office') ||
      queryLower.includes('paper') ||
      queryLower.includes('pen') ||
      queryLower.includes('diary') ||
      queryLower.includes('folder')) &&
    book.studyLevel === 'stationery'
  ) {
    score += 4;
  }
  if (
    (queryLower.includes('medical') ||
      queryLower.includes('mbbs') ||
      queryLower.includes('nursing') ||
      queryLower.includes('bsn') ||
      queryLower.includes('nurse') ||
      queryLower.includes('anatomy') ||
      queryLower.includes('physiology') ||
      queryLower.includes('pharma') ||
      queryLower.includes('pathology') ||
      queryLower.includes('clinical')) &&
    book.studyLevel === 'medical'
  ) {
    score += 4;
  }
  if (
    (queryLower.includes('novel') ||
      queryLower.includes('urdu') ||
      queryLower.includes('fiction') ||
      queryLower.includes('story') ||
      queryLower.includes('literature') ||
      queryLower.includes('classic') ||
      queryLower.includes('umera') ||
      queryLower.includes('nimra')) &&
    book.studyLevel === 'novels'
  ) {
    score += 4;
  }
  if (
    (queryLower.includes('law') || queryLower.includes('llb') || queryLower.includes('legal')) &&
    (categoryLower.includes('law') || titleLower.includes('law'))
  ) {
    score += 4;
  }
  if (
    (queryLower.includes('computer') ||
      queryLower.includes('programming') ||
      queryLower.includes('coding') ||
      queryLower.includes('software') ||
      queryLower.includes('algorithm')) &&
    (categoryLower.includes('computer') || categoryLower.includes('technology'))
  ) {
    score += 4;
  }

  return score;
}

/**
 * Compact catalog builder:
 * - Always gives rich details (ISBN, edition, publisher, MRP) for the top 10 relevant items
 * - Gives a super-compact 1-line entry for the remaining items so every title in the shop
 *   is still discoverable while cutting prompt size by >55% compared to the old verbose dump.
 */
function buildSystemInstruction(inventory: BookItem[], latestQuery: string): string {
  const queryLower = latestQuery.toLowerCase();
  const tokens = tokenize(latestQuery);

  const ranked = inventory
    .map((book) => ({ book, score: scoreBookForQuery(book, queryLower, tokens) }))
    .sort((a, b) => b.score - a.score);

  const topRelevant = ranked.filter((r) => r.score > 0).slice(0, 10);
  const topIds = new Set(topRelevant.map((r) => r.book.id));

  const detailedBlock =
    topRelevant.length > 0
      ? `Most Relevant Matches (full details):\n${topRelevant
          .map(
            ({ book: b }) =>
              `- "${b.title}" by ${b.author} | ${b.category} | Ed: ${b.edition} | Pub: ${b.publisher} | ISBN/SKU: ${b.isbn} | Rs. ${b.pricePkr.toLocaleString()}${b.originalPricePkr ? ` (MRP Rs. ${b.originalPricePkr.toLocaleString()})` : ''} | ${b.availability}`
          )
          .join('\n')}\n\n`
      : '';

  const compactRest = inventory
    .filter((b) => !topIds.has(b.id))
    .map((b) => `- ${b.title} — ${b.author} (${b.category}, Rs. ${b.pricePkr.toLocaleString()}, ${b.availability})`)
    .join('\n');

  return `You are the professional, warm, and fast AI Book Assistant for **Naimal Book Shop** ("Your Trusted Partner for All Your Book Requirements").

Store Facts:
- Proprietor: Mr. Waqas Ali | Address: North Karachi, Sector 5A/3, Karachi, Pakistan
- WhatsApp & Phone: ${WHATSAPP_NUMBER} (${WHATSAPP_LINK})
- Email: ${SHOP_EMAIL}
- Institutional Clients: Pakistan International School Jeddah, Indus University, Beaconhouse School, Al Hameed School, Commander Schooling System, and 500+ schools/colleges/libraries.
- Categories: ${ALL_CATEGORIES.join(', ')}
- Pakistan Delivery & COD: Flat **Rs. 400** delivery fee for orders of **Rs. 10,000 or below**. **FREE delivery** inside Pakistan for orders **above Rs. 10,000**. Cash on Delivery (COD) is **ONLY inside Pakistan** (NOT internationally).
- International Orders: Worldwide delivery available with **advance payment**; direct customers to WhatsApp ${WHATSAPP_NUMBER} for shipping quotes and payment instructions.
- Bulk / School Orders: Up to **28% discount** (25 to 50,000+ copies) via "Request Bulk Quotation" or WhatsApp ${WHATSAPP_NUMBER}.

Response Style Rules:
1. Answer directly and concisely in a polished, helpful bookstore tone (typically 2–6 short bullets or 2–4 crisp sentences).
2. Always quote **exact** titles, authors, and PKR prices (e.g., **Rs. 1,950**) from the catalog below. Include ISBN/edition when helpful or asked.
3. Only include delivery/COD or bulk-order details when relevant to the question (do not repeat the full store policy footer on every single reply).
4. Use clean Markdown: **bold** for book titles and prices, and simple "- " bullet lists. Never output raw JSON or invented prices/stock numbers.
5. If a requested book is NOT listed in the catalog below, politely explain we offer **Special Book Procurement & International Sourcing** and invite the customer to WhatsApp ${WHATSAPP_NUMBER} or use "Request Bulk Quotation".

${detailedBlock}Complete Live Catalog (remaining items):
${compactRest}`;
}

function findMatchedBooks(query: string, replyText: string, inventory: BookItem[]): MatchedBookSummary[] {
  const queryLower = query.toLowerCase();
  const replyLower = replyText.toLowerCase();
  const STOP_TOKENS = new Set([
    'and', 'for', 'the', 'with', 'book', 'books', 'price', 'prices', 'cost', 'rate',
    'international', 'delivery', 'shipping', 'charge', 'charges', 'cod', 'cash', 'order',
    'orders', 'discount', 'bulk', 'please', 'have', 'you', 'your', 'any', 'what', 'how',
    'can', 'get', 'need', 'want', 'show', 'list', 'give', 'tell', 'about', 'pakistan',
    'worldwide', 'payment', 'available', 'stock', 'store', 'shop', 'naimal', 'whatsapp',
    'contact', 'email', 'school', 'schools', 'popular', 'best',
  ]);
  const queryTokens = tokenize(query).filter((t) => t.length >= 3 && !STOP_TOKENS.has(t));
  const scored: { book: BookItem; score: number }[] = [];

  for (const book of inventory) {
    let score = 0;
    const titleLower = book.title.toLowerCase();
    const shortTitle = titleLower.split(/[\(\—\-–:]/)[0].trim();

    let directMatch = false;
    if (replyLower.includes(titleLower)) {
      score += 14;
      directMatch = true;
    } else if (shortTitle.length >= 6 && replyLower.includes(shortTitle)) {
      score += 10;
      directMatch = true;
    }
    if (book.isbn && (`${queryLower} ${replyLower}`).includes(book.isbn.toLowerCase())) {
      score += 12;
      directMatch = true;
    }

    const authorLower = book.author.toLowerCase();
    const categoryLower = book.category.toLowerCase();
    for (const token of queryTokens) {
      if (titleLower.includes(token)) score += 3;
      if (authorLower.includes(token)) score += 2;
      if (categoryLower.includes(token)) score += 2;
      if ((book.studyLevel ?? '').toLowerCase() === token) score += 2;
    }

    if (directMatch || score >= 6) {
      scored.push({ book, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ book }) => ({
      id: book.id,
      title: book.title,
      author: book.author,
      pricePkr: book.pricePkr,
      category: book.category,
      availability: book.availability,
    }));
}

function writeSseEvent(res: Response, event: string, data: unknown): void {
  if (res.writableEnded) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function getFriendlyError(err: unknown): { status: number; message: string } {
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : 500;
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const errMessage = err instanceof Error ? err.message : 'Unable to reach AI assistant.';

  if (code === 'CHAT_TIMEOUT' || status === 504) {
    return {
      status: 504,
      message: `The assistant took too long to reply. Please try again or message us on WhatsApp ${WHATSAPP_NUMBER}.`,
    };
  }
  if (status === 400 || status === 403 || errMessage.includes('API_KEY')) {
    return {
      status: 502,
      message: 'Please check your GEMINI_API_KEY in Settings > Secrets and try again.',
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: 'Our assistant is temporarily busy. Please try again in a few seconds.',
    };
  }
  if (status === 404) {
    return {
      status: 502,
      message: 'The assistant model is temporarily unavailable. Please try again shortly.',
    };
  }

  return {
    status: 500,
    message: `Unable to generate a response right now. Please try again or WhatsApp ${WHATSAPP_NUMBER}.`,
  };
}

function isRetriableUpstreamError(err: unknown): boolean {
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : 0;
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  return code === 'CHAT_TIMEOUT' || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

async function generateWithModel(
  ai: GoogleGenAI,
  model: string,
  conversationPrompt: string,
  systemInstruction: string,
  timeoutMs: number
): Promise<string> {
  const interaction = await withTimeout(
    ai.interactions.create({
      model,
      input: conversationPrompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    }),
    timeoutMs,
    'The assistant took too long to respond.'
  );
  return extractInteractionReply(
    interaction as {
      output_text?: string;
      steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
    }
  );
}

async function streamWithModel(
  ai: GoogleGenAI,
  model: string,
  conversationPrompt: string,
  systemInstruction: string,
  timeoutMs: number,
  onDelta: (chunk: string) => void,
  shouldStop: () => boolean
): Promise<string> {
  const startedAt = Date.now();
  const stream = await withTimeout(
    ai.interactions.create({
      model,
      input: conversationPrompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      stream: true,
      store: false,
    }),
    timeoutMs,
    'The assistant took too long to start responding.'
  );

  let fullText = '';
  for await (const event of stream) {
    if (shouldStop()) break;
    if (Date.now() - startedAt > timeoutMs) {
      const timeoutErr = new Error('The assistant stream timed out.') as Error & {
        status?: number;
        code?: string;
      };
      timeoutErr.status = 504;
      timeoutErr.code = 'CHAT_TIMEOUT';
      throw timeoutErr;
    }
    if (
      event.event_type === 'step.delta' &&
      event.delta?.type === 'text' &&
      typeof event.delta.text === 'string' &&
      event.delta.text.length > 0
    ) {
      fullText += event.delta.text;
      onDelta(event.delta.text);
    }
  }
  return fullText.trim();
}

export function createChatRouter() {
  const router = express.Router();

  router.post('/', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'AI Book Assistant requires GEMINI_API_KEY to be configured in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as { message?: unknown; history?: unknown; stream?: unknown };
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!message) {
      res.status(400).json({ error: 'Please enter a message for the book assistant.' });
      return;
    }
    if (message.length > 1200) {
      res.status(400).json({ error: 'Message must be 1,200 characters or fewer.' });
      return;
    }

    const history: ChatTurnInput[] = Array.isArray(body?.history)
      ? body.history
          .slice(-8)
          .filter(
            (item): item is ChatTurnInput =>
              Boolean(item) &&
              typeof item === 'object' &&
              ((item as ChatTurnInput).role === 'user' ||
                (item as ChatTurnInput).role === 'assistant') &&
              typeof (item as ChatTurnInput).text === 'string' &&
              (item as ChatTurnInput).text.trim().length > 0
          )
          .map((item) => ({
            role: item.role,
            text: item.text.trim().slice(0, 900),
          }))
      : [];

    const wantsStream =
      body?.stream === true ||
      String(req.headers.accept || '').toLowerCase().includes('text/event-stream');

    const { items: liveInventory, fingerprint } = getLiveInventory();
    const isFreshTurn = history.length === 0;
    const cacheKey = isFreshTurn ? normalizeCacheKey(message) : '';

    // Instant cached reply for repeated/starter single-turn questions
    if (isFreshTurn && cacheKey) {
      const cached = getCachedReply(cacheKey, fingerprint);
      if (cached) {
        if (wantsStream) {
          res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache, no-transform');
          res.setHeader('Connection', 'keep-alive');
          res.setHeader('X-Accel-Buffering', 'no');
          res.flushHeaders?.();
          writeSseEvent(res, 'delta', { text: cached.reply });
          writeSseEvent(res, 'done', {
            reply: cached.reply,
            matchedBooks: cached.matchedBooks,
            cached: true,
          });
          res.end();
          return;
        }
        res.json({
          reply: cached.reply,
          matchedBooks: cached.matchedBooks,
          cached: true,
        });
        return;
      }
    }

    const conversationPrompt =
      history.length > 0
        ? `Previous conversation:\n${history
            .map((h) => `${h.role === 'user' ? 'Customer' : 'Assistant'}: ${h.text}`)
            .join('\n')}\n\nCustomer: ${message}`
        : message;

    const systemInstruction = buildSystemInstruction(liveInventory, message);
    const ai = getAiClient(apiKey);

    // SSE Streaming path for instant first-token UX
    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      let clientClosed = false;
      res.on('close', () => {
        if (!res.writableEnded) {
          clientClosed = true;
        }
      });

      let emittedAny = false;
      const emitDelta = (chunk: string) => {
        emittedAny = true;
        writeSseEvent(res, 'delta', { text: chunk });
      };

      try {
        let reply = '';
        try {
          reply = await streamWithModel(
            ai,
            PRIMARY_MODEL,
            conversationPrompt,
            systemInstruction,
            PRIMARY_TIMEOUT_MS,
            emitDelta,
            () => clientClosed
          );
        } catch (primaryErr) {
          if (!emittedAny && !clientClosed && isRetriableUpstreamError(primaryErr)) {
            console.warn('Primary chat model failed, falling back:', primaryErr);
            reply = await streamWithModel(
              ai,
              FALLBACK_MODEL,
              conversationPrompt,
              systemInstruction,
              FALLBACK_TIMEOUT_MS,
              emitDelta,
              () => clientClosed
            );
          } else {
            throw primaryErr;
          }
        }

        if (clientClosed) return;

        if (!reply) {
          writeSseEvent(res, 'error', {
            error: `The assistant returned an empty response. Please try again or WhatsApp ${WHATSAPP_NUMBER}.`,
          });
          res.end();
          return;
        }

        const matchedBooks = findMatchedBooks(message, reply, liveInventory);
        if (isFreshTurn && cacheKey) {
          setCachedReply(cacheKey, fingerprint, reply, matchedBooks);
        }

        writeSseEvent(res, 'done', { reply, matchedBooks });
        res.end();
      } catch (err) {
        console.error('Gemini chat stream error:', err);
        if (!clientClosed && !res.writableEnded) {
          const { message: friendlyMsg } = getFriendlyError(err);
          writeSseEvent(res, 'error', { error: friendlyMsg });
          res.end();
        }
      }
      return;
    }

    // Standard JSON path (backward compatible)
    try {
      let reply = '';
      try {
        reply = await generateWithModel(
          ai,
          PRIMARY_MODEL,
          conversationPrompt,
          systemInstruction,
          PRIMARY_TIMEOUT_MS
        );
      } catch (primaryErr) {
        if (isRetriableUpstreamError(primaryErr)) {
          console.warn('Primary chat model failed, falling back:', primaryErr);
          reply = await generateWithModel(
            ai,
            FALLBACK_MODEL,
            conversationPrompt,
            systemInstruction,
            FALLBACK_TIMEOUT_MS
          );
        } else {
          throw primaryErr;
        }
      }

      if (!reply) {
        res.status(502).json({
          error: `The assistant returned an empty response. Please try again or WhatsApp ${WHATSAPP_NUMBER}.`,
        });
        return;
      }

      const matchedBooks = findMatchedBooks(message, reply, liveInventory);
      if (isFreshTurn && cacheKey) {
        setCachedReply(cacheKey, fingerprint, reply, matchedBooks);
      }

      res.json({ reply, matchedBooks });
    } catch (err: unknown) {
      if (res.headersSent) return;
      console.error('Gemini chat error:', err);
      const { status, message: friendlyMsg } = getFriendlyError(err);
      res.status(status).json({ error: friendlyMsg });
    }
  });

  return router;
}
