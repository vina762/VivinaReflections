import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const STUDIO_MODEL = 'gemini-helium';

const VIVINA_EDITORIAL_VOICE = `
You are writing strictly for Vivina Reflections:
"A quiet place where people learn to understand themselves, heal gently, and navigate life with wisdom."

Tone & Voice:
- Mature, thoughtful, compassionate, practical, emotionally intelligent, honest, hopeful, and respectful of diverse life experiences.
- Help readers recognise and understand what they may be experiencing, explore underlying reasons and circumstances, consider a different perspective, identify what may be within their control, find a realistic next step, and recover grounded hope without unrealistic promises.

Strict Editorial Boundaries:
- Avoid generic motivational slogans, empty encouragement, repetitive advice, and artificial word-count padding.
- Do NOT use phrases like "just move on", "everything happens for a reason", or "never give up" unless critically examining them in context.
- Never diagnose readers, make unsupported clinical/psychological claims, or imply that Vivina Reflections is a medical, psychiatric, counselling, or emergency service.
- Never invent founder qualifications, credentials, personal stories, or testimonials.
- Never pressure readers to disclose private or sensitive personal details in reflection exercises.
`.trim();

export type StudioTask =
  | 'outline'
  | 'article'
  | 'audio_script'
  | 'video_script'
  | 'short_video_script'
  | 'reflection_exercise'
  | 'social_pack'
  | 'newsletter'
  | 'seo_metadata';

export type StudioTransformAction =
  | 'rewrite'
  | 'expand'
  | 'shorten'
  | 'alternative_titles'
  | 'critique';

export interface VerifiedAdminClaims {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface ContentStudioRouterOptions {
  rootDir: string;
  verifyIdToken: (token: string) => Promise<VerifiedAdminClaims>;
  requireSameOrigin: (req: Request, res: Response, next: NextFunction) => void;
  isRateLimited: (key: string, maxRequests?: number) => boolean;
}

// Single-source-of-truth server-side owner/allowlist lookup.
// Never sends emails to the client or duplicates the owner literal in TypeScript.
function resolveAllowedAdminEmails(rootDir: string): Set<string> {
  const allowed = new Set<string>();

  const envOwner = process.env.OWNER_ADMIN_EMAIL?.trim().toLowerCase();
  if (envOwner) allowed.add(envOwner);

  const envList = process.env.ADMIN_EMAIL_ALLOWLIST || '';
  for (const raw of envList.split(',')) {
    const email = raw.trim().toLowerCase();
    if (email && email.includes('@')) allowed.add(email);
  }

  // Fallback to the owner rule declared in firestore.rules (server-only read)
  if (allowed.size === 0) {
    try {
      const rulesPath = path.resolve(rootDir, 'firestore.rules');
      if (fs.existsSync(rulesPath)) {
        const rulesText = fs.readFileSync(rulesPath, 'utf8');
        const match = /request\.auth\.token\.email\s*==\s*'([^']+)'/.exec(rulesText);
        if (match?.[1]) {
          allowed.add(match[1].trim().toLowerCase());
        }
      }
    } catch {
      // Fail closed when rules cannot be read
    }
  }

  return allowed;
}

let cachedClient: GoogleGenAI | null = null;
let cachedKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey) return null;
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

const VALID_TASKS: StudioTask[] = [
  'outline',
  'article',
  'audio_script',
  'video_script',
  'short_video_script',
  'reflection_exercise',
  'social_pack',
  'newsletter',
  'seo_metadata',
];

const VALID_TRANSFORMS: StudioTransformAction[] = [
  'rewrite',
  'expand',
  'shorten',
  'alternative_titles',
  'critique',
];

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(withoutFences) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Model response was not a JSON object.');
  }
  return parsed as Record<string, unknown>;
}

function buildJsonShapeInstructions(task: StudioTask): string {
  if (task === 'seo_metadata') {
    return `Return ONLY a valid JSON object (no markdown fences) with these exact keys:
- "title": string (display title)
- "summary": string (concise editorial summary)
- "seoTitle": string (honest, search-friendly title)
- "metaDescription": string (under 160 characters)
- "slug": string (lowercase hyphenated URL slug)
- "focusKeyword": string
- "relatedKeywords": string[] (4-8 honest related phrases)
- "excerpt": string
- "tags": string[]
- "youtubeTitle": string
- "youtubeDescription": string
- "youtubeTags": string[]
- "thumbnailConcept": string
- "internalLinks": string[]`;
  }

  return `Return ONLY a valid JSON object (no markdown fences) with these exact keys:
- "title": string (thoughtful, grounded title in the Vivina Reflections voice)
- "summary": string (concise overview in 1-3 sentences)
- "sections": array of 5-9 objects, each with:
  - "heading": string (clear section heading or label)
  - "body": string (substantive, well-developed content with arguments, realistic everyday examples, and practical insights — never one-word placeholders)
  - "visualCue": string (optional calm visual suggestion, pause cue, or editorial note)
- "suggestedDuration": string (e.g. "7–9 min read" or appropriate duration)
- "emotionalProgression": string (brief note on the arc)
- "callToAction": string (calm, non-pushy closing invitation)
- "relatedArticles": string[] (3-5 suggested related article topics)`;
}

function normalizeGeneratedData(
  task: StudioTask,
  raw: Record<string, unknown>
): Record<string, unknown> {
  if (task === 'seo_metadata') {
    const strArr = (v: unknown) =>
      Array.isArray(v)
        ? v.filter((x): x is string => typeof x === 'string').map((x) => x.trim()).filter(Boolean).slice(0, 20)
        : [];
    return {
      title: cleanText(raw.title, 200) || 'SEO & Publishing Metadata',
      summary: cleanText(raw.summary, 1000),
      seoTitle: cleanText(raw.seoTitle, 200),
      metaDescription: cleanText(raw.metaDescription, 320),
      slug: cleanText(raw.slug, 120),
      focusKeyword: cleanText(raw.focusKeyword, 120),
      relatedKeywords: strArr(raw.relatedKeywords),
      excerpt: cleanText(raw.excerpt, 500),
      tags: strArr(raw.tags),
      youtubeTitle: cleanText(raw.youtubeTitle, 200),
      youtubeDescription: cleanText(raw.youtubeDescription, 2500),
      youtubeTags: strArr(raw.youtubeTags),
      thumbnailConcept: cleanText(raw.thumbnailConcept, 600),
      internalLinks: strArr(raw.internalLinks),
    };
  }

  const rawSections = Array.isArray(raw.sections) ? raw.sections : [];
  const sections = rawSections
    .slice(0, 30)
    .map((entry, index) => {
      const obj = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {};
      return {
        id: `sec-${index + 1}`,
        heading: cleanText(obj.heading, 200),
        body: cleanText(obj.body, 8000),
        visualCue: cleanText(obj.visualCue, 1000),
      };
    })
    .filter((s) => s.heading || s.body);

  const relatedArticles = Array.isArray(raw.relatedArticles)
    ? raw.relatedArticles
        .filter((x): x is string => typeof x === 'string')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 8)
    : [];

  return {
    title: cleanText(raw.title, 200),
    summary: cleanText(raw.summary, 1000),
    sections,
    suggestedDuration: cleanText(raw.suggestedDuration, 80),
    emotionalProgression: cleanText(raw.emotionalProgression, 600),
    callToAction: cleanText(raw.callToAction, 500),
    relatedArticles,
  };
}

function buildTaskPrompt(task: StudioTask, input: Record<string, unknown>): string {
  const topic = cleanText(input.topic, 250);
  const audience = cleanText(input.audience, 300);
  const mainIssue = cleanText(input.mainIssue, 600);
  const desiredOutcome = cleanText(input.desiredOutcome, 500);
  const category = cleanText(input.category, 100);
  const length = cleanText(input.length, 80);
  const platform = cleanText(input.platform, 80);
  const series = cleanText(input.series, 120);
  const sourceContent = cleanText(input.sourceContent, 24000);

  const commonContext = [
    topic && `Main topic: ${topic}`,
    category && `Category: ${category}`,
    audience && `Intended audience: ${audience}`,
    mainIssue && `Main issue being explored: ${mainIssue}`,
    desiredOutcome && `Desired outcome for the reader: ${desiredOutcome}`,
    length && `Suggested length: ${length}`,
    platform && `Target platform: ${platform}`,
    series && `Series: ${series}`,
  ]
    .filter(Boolean)
    .join('\n');

  const sourceBlock = sourceContent
    ? `\nApproved source material to adapt or build from:\n---\n${sourceContent}\n---\n`
    : '';

  const refinementNote = cleanText(input.refinementNote, 600);
  const refinementBlock = refinementNote
    ? `\nAdministrator refinement guidance:\n${refinementNote}\n`
    : '';
  const jsonFormat = `\n\n${buildJsonShapeInstructions(task)}`;

  switch (task) {
    case 'outline':
      return `Create a structured Article Outline with clear sections: Proposed Title & Core Angle, Introduction, Main Exploration Headings (with supporting arguments and realistic everyday examples), Practical Insights, Reflection Questions, and Thoughtful Conclusion.\n${commonContext}${sourceBlock}${refinementBlock}${jsonFormat}`;
    case 'article':
      return `Write a complete, deeply thoughtful Vivina Reflections article based on the context and approved outline below. Include a compelling introduction, clear exploration of the subject, meaningful explanations, realistic examples, practical guidance, reflection questions where natural, a thoughtful conclusion, and suggested related articles. Avoid repetition and artificial padding.\n${commonContext}${sourceBlock}${refinementBlock}${jsonFormat}`;
    case 'audio_script':
      return `Convert this topic/article into a natural conversational spoken script suitable for narration in ${series || 'Conversations with Vivina'}. Sound like a warm, honest conversation with one listener — never a formal essay read aloud. Include opening, natural transitions, brief [pause] cues in visualCue, reflective questions, and a gentle closing.\n${commonContext}${sourceBlock}${refinementBlock}${jsonFormat}`;
    case 'video_script':
      return `Write a narrated video script designed for voice-over over illustrations, cinematic scenes, and supporting visuals (do NOT assume characters speak to camera). Include Opening Hook, Narration sections, scene-by-scene visual suggestions and transitions in visualCue, emotional progression, closing message, and a calm call to action.\n${commonContext}${sourceBlock}${refinementBlock}${jsonFormat}`;
    case 'short_video_script':
      return `Create purpose-built short-form video scripts for ${platform || 'YouTube Shorts, Facebook Reels, and TikTok'}. Do NOT cut random paragraphs from a longer article. Each section should represent one focused short script with an engaging opening, one central message, meaningful development, memorable natural ending, suggested duration, and visual direction in visualCue.\n${commonContext}${sourceBlock}${refinementBlock}${jsonFormat}`;
    case 'reflection_exercise':
      return `Create a practical, non-clinical reflection exercise with sections for: Exercise Purpose, Short Introduction, Guided Reflection Questions (gentle and non-intrusive — never pressuring people to share private or sensitive details), Practical Activity or Action, and Closing Encouragement.\n${commonContext}${sourceBlock}${refinementBlock}${jsonFormat}`;
    case 'social_pack':
      return `Adapt this approved content into a differentiated social media pack with separate sections tailored to each platform (not identical copied text): Facebook Post, Instagram Caption, LinkedIn Post (where appropriate), Short Quotes from the approved piece, Discussion Questions, Carousel Content Ideas, and Video Captions.\n${commonContext}${sourceBlock}${refinementBlock}${jsonFormat}`;
    case 'newsletter':
      return `Write a quiet, personal newsletter adaptation drawn from this approved content, suited for email readers of Vivina Reflections. Include Subject Line options, Greeting & Opening, Core Reflection, One Practical Takeaway, Link Invitation to the full piece, and Gentle Sign-Off.\n${commonContext}${sourceBlock}${refinementBlock}${jsonFormat}`;
    case 'seo_metadata':
      return `Generate honest, helpful SEO and publishing metadata without clickbait, misleading promises, or irrelevant keywords. Include SEO title, meta description (under 160 chars), URL slug, focus keyword, related keywords, excerpt, category tags, YouTube title/description/tags, thumbnail concept, and internal linking suggestions.\n${commonContext}${sourceBlock}${refinementBlock}${jsonFormat}`;
  }
}

export function createContentStudioRouter({
  rootDir,
  verifyIdToken,
  requireSameOrigin,
  isRateLimited,
}: ContentStudioRouterOptions) {
  const router = express.Router();

  // Route-scoped JSON body limit so full articles/scripts can be transformed
  // without increasing payload limits on public enquiry/newsletter routes.
  router.use(express.json({ limit: '256kb' }));

  const requireVerifiedAdmin = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.get('authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Administrator sign-in is required.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || token.length > 8192) {
      res.status(401).json({ error: 'Invalid authentication token.' });
      return;
    }

    try {
      const claims = await verifyIdToken(token);
      if (!claims.emailVerified || !claims.email) {
        res.status(403).json({ error: 'A verified email address is required.' });
        return;
      }

      const allowedEmails = resolveAllowedAdminEmails(rootDir);
      if (allowedEmails.size === 0 || !allowedEmails.has(claims.email.toLowerCase())) {
        res.status(403).json({
          error:
            'This account is not authorised for server-side Content Studio AI generation.',
        });
        return;
      }

      res.locals.adminClaims = claims;
      next();
    } catch {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    }
  };

  router.get('/status', requireSameOrigin, requireVerifiedAdmin, (_req: Request, res: Response) => {
    const client = getGeminiClient();
    const allowedCount = resolveAllowedAdminEmails(rootDir).size;
    res.status(200).json({
      ok: true,
      aiConfigured: Boolean(client),
      model: STUDIO_MODEL,
      adminAllowlistConfigured: allowedCount > 0,
      persistenceTarget: 'firestore',
      note: client
        ? 'Server-side AI integration is configured and ready.'
        : 'GEMINI_API_KEY is not configured in the server environment.',
    });
  });

  router.post(
    '/generate',
    requireSameOrigin,
    requireVerifiedAdmin,
    async (req: Request, res: Response) => {
      const claims = res.locals.adminClaims as VerifiedAdminClaims;
      if (isRateLimited(`studio_gen:${claims.uid}`, 40)) {
        res.status(429).json({
          error: 'Too many generation requests in a short window. Please wait a few minutes.',
        });
        return;
      }

      const body =
        req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const task = cleanText(body.task, 40) as StudioTask;
      if (!VALID_TASKS.includes(task)) {
        res.status(400).json({ error: 'Unsupported Content Studio generation task.' });
        return;
      }

      const topic = cleanText(body.topic, 250);
      const sourceContent = cleanText(body.sourceContent, 24000);
      if (topic.length < 3 && sourceContent.length < 20) {
        res.status(400).json({
          error: 'Please enter a main topic (at least 3 characters) or provide approved source content.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'AI generation is not configured on the server yet. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      try {
        const interaction = await ai.interactions.create({
          model: STUDIO_MODEL,
          input: buildTaskPrompt(task, body),
          system_instruction: `${VIVINA_EDITORIAL_VOICE}\n\nAlways respond with valid JSON only.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
          },
        });

        const rawJson = interaction.output_text?.trim();
        if (!rawJson) {
          res.status(502).json({
            error: 'The AI service returned an empty response. Please try again.',
          });
          return;
        }

        const parsed = normalizeGeneratedData(task, extractJsonObject(rawJson));
        res.status(200).json({
          ok: true,
          task,
          model: STUDIO_MODEL,
          data: parsed,
          generatedAt: new Date().toISOString(),
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : '';
        if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
          res.status(429).json({
            error: 'AI quota limit reached. Please wait briefly or review your API billing tier.',
          });
          return;
        }
        if (message.includes('API_KEY_INVALID') || message.includes('403')) {
          res.status(502).json({
            error:
              'The configured Gemini API key was rejected. Please verify it in Settings > Secrets.',
          });
          return;
        }
        res.status(502).json({
          error: 'Could not generate Content Studio output right now. Please try again.',
        });
      }
    }
  );

  router.post(
    '/transform',
    requireSameOrigin,
    requireVerifiedAdmin,
    async (req: Request, res: Response) => {
      const claims = res.locals.adminClaims as VerifiedAdminClaims;
      if (isRateLimited(`studio_tx:${claims.uid}`, 60)) {
        res.status(429).json({
          error: 'Too many editing requests in a short window. Please wait a few minutes.',
        });
        return;
      }

      const body =
        req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const action = cleanText(body.action, 40) as StudioTransformAction;
      if (!VALID_TRANSFORMS.includes(action)) {
        res.status(400).json({ error: 'Unsupported editorial transform action.' });
        return;
      }

      const text = cleanText(body.text, 24000);
      const instruction = cleanText(body.instruction, 500);
      if (text.length < 5) {
        res.status(400).json({ error: 'Please provide text for editorial refinement.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'AI generation is not configured on the server yet. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      let prompt = '';

      if (action === 'alternative_titles') {
        prompt = `Suggest 5 distinct, mature, non-clickbait titles in the Vivina Reflections voice for the following piece.\n${instruction ? `Focus: ${instruction}\n` : ''}---\n${text}\n---\n\nReturn ONLY valid JSON with key "titles" (array of 5 strings).`;
      } else if (action === 'critique') {
        prompt = `Review this draft gently against the Vivina Reflections editorial standards (real human concern, depth, genuine understanding, no clichés, compassionate tone, practical value, authentic voice, accurate claims, meaningful next step). Provide specific improvement suggestions only — do NOT approve or publish.\n---\n${text}\n---\n\nReturn ONLY valid JSON with keys "strengths" (string[]), "suggestions" (string[]), and "flaggedPhrases" (string[]).`;
      } else {
        const verb =
          action === 'expand'
            ? 'Expand thoughtfully with meaningful depth and realistic clarity (no padding)'
            : action === 'shorten'
              ? 'Shorten cleanly while preserving warmth, clarity, and the central insight'
              : 'Rewrite with greater clarity, warmth, and editorial maturity in the Vivina Reflections voice';
        prompt = `${verb}.\n${instruction ? `Administrator guidance: ${instruction}\n` : ''}---\n${text}\n---\n\nReturn ONLY valid JSON with keys "revisedText" (string) and "note" (brief note on what changed).`;
      }

      try {
        const interaction = await ai.interactions.create({
          model: STUDIO_MODEL,
          input: prompt,
          system_instruction: `${VIVINA_EDITORIAL_VOICE}\n\nAlways respond with valid JSON only.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
          },
        });

        const rawJson = interaction.output_text?.trim();
        if (!rawJson) {
          res.status(502).json({ error: 'The AI service returned an empty response.' });
          return;
        }

        res.status(200).json({
          ok: true,
          action,
          model: STUDIO_MODEL,
          data: extractJsonObject(rawJson),
          generatedAt: new Date().toISOString(),
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : '';
        if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
          res.status(429).json({
            error: 'AI quota limit reached. Please wait briefly or review your API billing tier.',
          });
          return;
        }
        res.status(502).json({
          error: 'Could not complete the editorial refinement right now. Please try again.',
        });
      }
    }
  );

  return router;
}
