import type { Article, PageId } from '../types';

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
  compass: {
    title: 'Reflection Compass — Vivina Reflections',
    description:
      'Explore gentle guidance tailored to what you would like help understanding today—no account needed and no personal data collected.',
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
  'not-found': {
    title: 'Page Not Found — Vivina Reflections',
    description: 'The requested page could not be found on Vivina Reflections.',
  },
};

function setMetaTag(selector: string, content: string): void {
  const el = document.querySelector(selector);
  if (el) {
    el.setAttribute('content', content);
  }
}

function setCanonical(url: string): void {
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = url;
}

function setStructuredData(article?: Article): void {
  const id = 'vivina-dynamic-ld';
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!article) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    articleSection: article.category,
    publisher: {
      '@type': 'Organization',
      name: 'Vivina Reflections',
    },
  });
}

export function applyPageSeo(page: PageId, article?: Article): void {
  const fallback = PAGE_SEO[page] || PAGE_SEO.home;
  const title = article ? `${article.title} — Vivina Reflections` : fallback.title;
  const description = article ? article.excerpt : fallback.description;
  const canonicalUrl = `${window.location.origin}${window.location.pathname}`;

  document.title = title;
  setMetaTag('meta[name="description"]', description);
  setMetaTag('meta[property="og:title"]', title);
  setMetaTag('meta[property="og:description"]', description);
  setMetaTag('meta[name="twitter:title"]', title);
  setMetaTag('meta[name="twitter:description"]', description);
  setCanonical(canonicalUrl);

  let ogUrl = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
  if (!ogUrl) {
    ogUrl = document.createElement('meta');
    ogUrl.setAttribute('property', 'og:url');
    document.head.appendChild(ogUrl);
  }
  ogUrl.setAttribute('content', canonicalUrl);

  setStructuredData(article);
}
