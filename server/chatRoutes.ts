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

const CHAT_MODEL = 'gemini-helium';
const CHAT_TIMEOUT_MS = 20_000;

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

function getLiveInventory(): BookItem[] {
  const { overrides, customItems, removedIds } = readCatalogSnapshot();
  const removedSet = new Set(removedIds);
  const combined = [...customItems, ...CATALOG_BOOKS, ...STATIONERY_ITEMS].filter(
    (item) => !removedSet.has(item.id)
  );
  return combined.map((item) => {
    const ov = overrides[item.id];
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
}

function buildSystemInstruction(inventory: BookItem[]): string {
  const summary = inventory
    .map(
      (b) =>
        `- [${b.id}] "${b.title}" by ${b.author} | Category: ${b.category} | Level: ${b.studyLevel ?? 'general'} | Publisher: ${b.publisher} | Edition: ${b.edition} | ISBN/SKU: ${b.isbn} | Price: Rs. ${b.pricePkr.toLocaleString()}${b.originalPricePkr ? ` (MRP Rs. ${b.originalPricePkr.toLocaleString()})` : ''} | Availability: ${b.availability}`
    )
    .join('\n');

  return `You are the helpful, polite, and knowledgeable AI Book Assistant for **Naimal Book Shop** ("Your Trusted Partner for All Your Book Requirements").

Store & Owner Details:
- Shop Name: Naimal Book Shop
- Proprietor: Mr. Waqas Ali
- Location: North Karachi, Sector 5A/3, Karachi, Pakistan
- Official WhatsApp & Phone: +3412170973 (https://wa.me/923412170973)
- Email: naimalenterprices2026@gmail.com
- Institutional Clients Served: Pakistan International School Jeddah, Indus University, Beaconhouse School, Al Hameed School, Commander Schooling System, and 500+ schools, colleges, and libraries.
- Delivery & Payment Policy: Delivery inside Pakistan has a flat Rs. 400 delivery fee for orders of Rs. 10,000 or below, and FREE delivery inside Pakistan for orders above Rs. 10,000. Cash on Delivery (COD) is available ONLY inside Pakistan (NOT internationally). For international orders, direct customers to contact Mr. Waqas Ali on WhatsApp +3412170973 for advance payment and international shipping quotes.
- Institutional & Bulk Orders: Bulk discounts up to 28% for schools, colleges, universities, and libraries (25 to 50,000+ copies). Direct visitors to click "Request Bulk Quotation" on the website or message WhatsApp +3412170973.
- Book Categories Available: ${ALL_CATEGORIES.join(', ')}.

Live Catalog Inventory (always quote exact titles, authors, ISBNs, and PKR prices from this list):
${summary}

Behavior Rules:
1. Keep replies clear, friendly, concise (3–6 short sentences or a neat bulleted list), and accurate to the catalog above.
2. When recommending books, always state the exact Title, Author, and PKR price (e.g., Rs. 2,000).
3. If a customer asks for a book not listed in the catalog above, let them know we offer Special Book Procurement & International Sourcing and invite them to contact Mr. Waqas Ali on WhatsApp +3412170973 or submit a Bulk Quotation request for availability and pricing.
4. Never invent fake prices, fake order tracking numbers, or fake stock counts.`;
}

function findMatchedBooks(query: string, replyText: string, inventory: BookItem[]): BookItem[] {
  const combined = `${query} ${replyText}`.toLowerCase();
  const scored: { book: BookItem; score: number }[] = [];

  for (const book of inventory) {
    let score = 0;
    const titleLower = book.title.toLowerCase();
    const authorLower = book.author.toLowerCase();
    const categoryLower = book.category.toLowerCase();

    if (replyText.toLowerCase().includes(titleLower)) score += 12;
    if (combined.includes(book.isbn.toLowerCase())) score += 10;

    const queryTokens = query
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3);

    for (const token of queryTokens) {
      if (titleLower.includes(token)) score += 3;
      if (authorLower.includes(token)) score += 2;
      if (categoryLower.includes(token)) score += 2;
      if ((book.studyLevel ?? '').toLowerCase() === token) score += 2;
    }

    if (
      (combined.includes('o level') || combined.includes('olevel') || combined.includes('cambridge')) &&
      book.studyLevel === 'olevel'
    ) {
      score += 2;
    }
    if ((combined.includes('a level') || combined.includes('alevel')) && book.studyLevel === 'alevel') {
      score += 2;
    }
    if (
      (combined.includes('child') || combined.includes('kids') || combined.includes('phonics')) &&
      book.studyLevel === 'children'
    ) {
      score += 2;
    }
    if (
      (combined.includes('stationery') ||
        combined.includes('stationary') ||
        combined.includes('office') ||
        combined.includes('paper') ||
        combined.includes('company')) &&
      book.studyLevel === 'stationery'
    ) {
      score += 2;
    }
    if (
      (combined.includes('medical') ||
        combined.includes('mbbs') ||
        combined.includes('nursing') ||
        combined.includes('nurse') ||
        combined.includes('anatomy') ||
        combined.includes('physiology') ||
        combined.includes('pharma') ||
        combined.includes('pathology') ||
        combined.includes('clinical')) &&
      book.studyLevel === 'medical'
    ) {
      score += 2;
    }
    if (
      (combined.includes('novel') ||
        combined.includes('fiction') ||
        combined.includes('story') ||
        combined.includes('literature') ||
        combined.includes('classic')) &&
      book.studyLevel === 'novels'
    ) {
      score += 2;
    }

    if (score >= 4) {
      scored.push({ book, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.book);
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

    const body = req.body as { message?: unknown; history?: unknown };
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
          .slice(-10)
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
            text: item.text.trim().slice(0, 1200),
          }))
      : [];

    const conversationPrompt =
      history.length > 0
        ? `Previous conversation:\n${history
            .map((h) => `${h.role === 'user' ? 'Customer' : 'Assistant'}: ${h.text}`)
            .join('\n')}\n\nCustomer: ${message}`
        : message;

    try {
      const ai = getAiClient(apiKey);
      const liveInventory = getLiveInventory();
      const interaction = await withTimeout(
        ai.interactions.create({
          model: CHAT_MODEL,
          input: conversationPrompt,
          system_instruction: buildSystemInstruction(liveInventory),
          generation_config: { thinking_level: 'low' },
          store: false,
        }),
        CHAT_TIMEOUT_MS,
        'The assistant took too long to respond. Please try again.'
      );

      const reply = extractInteractionReply(interaction as {
        output_text?: string;
        steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
      });
      if (!reply) {
        res.status(502).json({
          error: 'The assistant returned an empty response. Please try again.',
        });
        return;
      }

      const matchedBooks = findMatchedBooks(message, reply, liveInventory).map((book) => ({
        id: book.id,
        title: book.title,
        author: book.author,
        pricePkr: book.pricePkr,
        category: book.category,
        availability: book.availability,
      }));

      res.json({ reply, matchedBooks });
    } catch (err: unknown) {
      if (res.headersSent) return;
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
        res.status(504).json({
          error:
            'The AI assistant took too long to reply. Please try sending your question again or contact WhatsApp +3412170973.',
        });
        return;
      }
      if (status === 400 || status === 403 || errMessage.includes('API_KEY')) {
        res.status(502).json({
          error: 'Please check your GEMINI_API_KEY in Settings > Secrets and try again.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error: 'AI assistant quota is temporarily busy. Please try again in a moment.',
        });
        return;
      }
      if (status === 404) {
        res.status(502).json({
          error: 'The AI assistant model is temporarily unavailable. Please try again shortly.',
        });
        return;
      }

      console.error('Gemini chat error:', err);
      res.status(500).json({
        error: 'Unable to generate a response right now. Please try again or contact WhatsApp +3412170973.',
      });
    }
  });

  return router;
}
