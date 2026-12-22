import type { PageId } from '../types';

const PAGE_SEO: Record<PageId, { title: string; description: string }> = {
  home: {
    title: 'Vivina Reflections — Understand Yourself, Heal Gently',
    description:
      'A quiet place where people learn to understand themselves, heal gently, and navigate life with wisdom through reflections, audio, video, and journals.',
  },
  'start-here': {
    title: 'Start Here — Vivina Reflections',
    description:
      'Choose a gentle starting pathway suited to what you are carrying today, from healing and relationships to starting again and self-understanding.',
  },
  blog: {
    title: 'The Blog — Vivina Reflections',
    description:
      'Thoughtful essays on self-understanding, healing and recovery, relationships, life decisions, starting again, and emotional wellbeing.',
  },
  listen: {
    title: 'Listen — Audio Library | Vivina Reflections',
    description:
      'Quiet audio series including Conversations with Vivina, Whispers to the Wounded, Letters Never Sent, Quiet Truths, Unshackle Within, and Grace for Today.',
  },
  watch: {
    title: 'Watch — Video Library | Vivina Reflections',
    description:
      'Explore illustrated life stories, deep reflections, conversations with Vivina, short reflections, and special series.',
  },
  journey: {
    title: 'Your Journey & Free Journal — Vivina Reflections',
    description:
      'Download the Free Self-Reflection Journal, practise free reflection exercises, and preview upcoming journals and workbooks.',
  },
  support: {
    title: 'Find Support — Vivina Reflections',
    description:
      'Country-based support directory framework starting with Kenya, with emergency disclaimer and strict verification standards.',
  },
  resources: {
    title: 'Resources — Vivina Reflections',
    description:
      'A curated library of books, courses, tools, audio, video, and verified support organisations for reflective living.',
  },
  about: {
    title: 'About — Vivina Reflections',
    description:
      'Learn about the purpose, central message, and values guiding Vivina Reflections.',
  },
  contact: {
    title: 'Contact — Vivina Reflections',
    description:
      'Send a private enquiry or subscribe to quiet reflections by email with transparent privacy wording.',
  },
  admin: {
    title: 'Administrator Access — Vivina Reflections',
    description: 'Private administrator area protected by authentication and database security rules.',
  },
};

export function applyPageSeo(page: PageId): void {
  const entry = PAGE_SEO[page] || PAGE_SEO.home;
  document.title = entry.title;

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) {
      el.setAttribute('content', content);
    }
  };

  setMeta('meta[name="description"]', entry.description);
  setMeta('meta[property="og:title"]', entry.title);
  setMeta('meta[property="og:description"]', entry.description);
  setMeta('meta[name="twitter:title"]', entry.title);
  setMeta('meta[name="twitter:description"]', entry.description);
}
