import { useEffect } from 'react';
import type { FaqItem } from '../content/types';

export const SITE_ORIGIN = 'https://www.salariodoservidor.com.br';

interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface DocumentSeoOptions {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  publishedOrUpdated?: string;
  breadcrumbs?: BreadcrumbItem[];
  faq?: FaqItem[];
  schemaKind?: 'Article' | 'Dataset' | 'WebPage';
}

function upsertMeta(selector: string, attrs: Record<string, string>, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function useDocumentSeo(options: DocumentSeoOptions) {
  const {
    title,
    description,
    path,
    type = 'website',
    publishedOrUpdated,
    breadcrumbs,
    faq,
    schemaKind = 'WebPage',
  } = options;

  useEffect(() => {
    const cleanPath = path.split(/[?#]/, 1)[0];
    const canonicalUrl = `${SITE_ORIGIN}${cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`}`;
    document.title = title;

    upsertMeta('meta[name="description"]', { name: 'description' }, description);
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, title);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, description);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
    upsertMeta('meta[property="og:type"]', { property: 'og:type' }, type);
    upsertCanonical(canonicalUrl);

    const graph: Record<string, unknown>[] = [];

    if (schemaKind === 'Article') {
      graph.push({
        '@type': 'Article',
        headline: title,
        description,
        url: canonicalUrl,
        inLanguage: 'pt-BR',
        ...(publishedOrUpdated ? { dateModified: publishedOrUpdated } : {}),
        publisher: {
          '@type': 'Organization',
          name: 'Salário do Servidor',
          url: SITE_ORIGIN,
        },
      });
    } else if (schemaKind === 'Dataset') {
      graph.push({
        '@type': 'Dataset',
        name: title,
        description,
        url: canonicalUrl,
        inLanguage: 'pt-BR',
        ...(publishedOrUpdated ? { dateModified: publishedOrUpdated } : {}),
        creator: {
          '@type': 'Organization',
          name: 'Salário do Servidor',
          url: SITE_ORIGIN,
        },
      });
    } else {
      graph.push({
        '@type': 'WebPage',
        name: title,
        description,
        url: canonicalUrl,
        inLanguage: 'pt-BR',
      });
    }

    if (breadcrumbs && breadcrumbs.length > 0) {
      graph.push({
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          item: `${SITE_ORIGIN}${item.path.startsWith('/') ? item.path : `/${item.path}`}`,
        })),
      });
    }

    if (faq && faq.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      });
    }

    let script = document.head.querySelector<HTMLScriptElement>('script[data-seo-jsonld="true"]');
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo-jsonld', 'true');
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graph,
    });

    return () => {
      document.title = 'Simulador de salário do PJU e do MPU | Salário do Servidor';
      upsertMeta('meta[name="description"]', { name: 'description' }, 'Simulador de salário para servidores do PJU e do MPU, item por item: vencimento, gratificações, adicionais, previdência, imposto de renda, férias, 13º salário e verbas eventuais.');
      document.head.querySelector('link[rel="canonical"]')?.remove();
      document.head.querySelector('meta[property="og:url"]')?.remove();
      document.head.querySelector('script[data-seo-jsonld="true"]')?.remove();
      upsertMeta('meta[property="og:title"]', { property: 'og:title' }, document.title);
      upsertMeta('meta[property="og:description"]', { property: 'og:description' }, 'Simulador de salário para servidores do PJU e do MPU.');
      upsertMeta('meta[property="og:type"]', { property: 'og:type' }, 'website');
    };
  }, [title, description, path, type, publishedOrUpdated, breadcrumbs, faq, schemaKind]);
}
