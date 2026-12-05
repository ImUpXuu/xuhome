import { getCollection } from 'astro:content';
import { seoConfig } from '../config/seo';

export interface PostItem {
  id: string;
  slug: string;
  title: string;
  date: string;
  dateISO: string;
  /** frontmatter updated：仅日期 YYYY-MM-DD；无则 null */
  updated: string | null;
  updatedISO: string | null;
  content: string;
  description: string;
  img: string;
  tags: string[];
  keywords: string[];
  category: string;
}

export interface TalkItem {
  id: string;
  slug: string;
  title: string;
  date: string;
  dateISO: string;
  /** frontmatter updated：仅日期 YYYY-MM-DD；无则 null */
  updated: string | null;
  updatedISO: string | null;
  content: string;
  tags: string[];
  location: string;
  weather: string;
  mood: string;
  device: string;
}

/**
 * 把 frontmatter 日期统一格式化。js-yaml 把北京墙钟误存为 UTC 实例；
 * 用 UTC getter 保证任何构建机时区下输出一致
 * （本地时区 getter 在 UTC+8 机器上会把日期 +1 天）。
 */
function formatDate(raw: any): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return null;
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hours = String(d.getUTCHours()).padStart(2, '0');
  const minutes = String(d.getUTCMinutes()).padStart(2, '0');
  const seconds = String(d.getUTCSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

/** updated 只展示日期部分（YYYY-MM-DD），用于「最后更新于」 */
function formatDateOnly(raw: any): string | null {
  const full = formatDate(raw);
  return full ? full.slice(0, 10) : null;
}

export async function getProcessedPosts(): Promise<PostItem[]> {
  const rawPosts = await getCollection('posts');
  
  const processed = rawPosts.map((post: any) => {
    const data = post.data;
    let category = data.category || '';
    if (!category && Array.isArray(data.categories) && data.categories.length > 0) {
      category = data.categories[0];
    }

    let tags = [];
    if (Array.isArray(data.tags)) {
      tags = data.tags;
    } else if (typeof data.tags === 'string') {
      tags = data.tags.split(',').map((t: string) => t.trim());
    }

    let keywords: string[] = [];
    if (Array.isArray(data.keywords)) {
      keywords = data.keywords.map((k: string) => String(k).trim()).filter(Boolean);
    } else if (typeof data.keywords === 'string') {
      keywords = data.keywords.split(/[,，]/).map((k: string) => k.trim()).filter(Boolean);
    } else if (typeof data.keyword === 'string') {
      keywords = data.keyword.split(/[,，]/).map((k: string) => k.trim()).filter(Boolean);
    }

    let parsedDate = '未知时间';
    const rawDate = data.date || data.published;
    if (rawDate) {
      const formatted = formatDate(rawDate);
      if (formatted) parsedDate = formatted;
    }

    let customSlug = post.slug || post.id;
    if (data.slug && typeof data.slug === 'string' && data.slug.trim() !== '') {
      customSlug = data.slug.trim();
    }
    
    // Normalize pre-encoded slugs from frontmatter (e.g. from imported Wordpress data)
    if (customSlug.includes('%')) {
      try {
        customSlug = decodeURIComponent(customSlug);
      } catch (e) {
        // Fallback to original if not a valid encoding
      }
    }

    // 1) frontmatter 里显式声明的封面图
    // 2) 正文里第一张 Markdown/HTML 图片（![](...)、<img src=...>）
    // 3) 默认兜底（通常是站长头像）
    const firstBodyImg = (() => {
      const body = post.body || '';
      // 优先匹配 Markdown 图片 ![alt](url) —— 取括号里的 URL
      const md = body.match(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/);
      if (md) return md[1];
      // 其次匹配 HTML <img src="..."> / <img src=...>
      const html = body.match(/<img\b[^>]*\bsrc=["']?([^"'\s>]+)/i);
      if (html) return html[1];
      return '';
    })();

    return {
      id: post.id || customSlug,
      slug: customSlug,
      title: data.title || '无标题文章',
      date: parsedDate,
      dateISO: parsedDate.replace(' ', 'T'),
      updated: formatDateOnly(data.updated),
      updatedISO: formatDateOnly(data.updated),
      content: post.body || '',
      description: (() => {
        let desc = data.description || data.summary || '';
        if (!desc && post.body) {
          const lines = post.body.split('\n').filter(l => {
            const t = l.trim();
            return t && !t.startsWith('#') && !t.startsWith('![') && !t.startsWith('<') && !t.startsWith('---');
          });
          desc = lines[0] ? lines[0].replace(/[\[\]]/g, '').slice(0, 200) : '';
        }
        return desc;
      })(),
      img: data.img || data.image || data.cover || firstBodyImg || seoConfig.defaultImage,
      tags,
      keywords,
      category
    };
  });

  // Sort descending by date
  return processed.sort((a, b) => {
    const aUnknown = a.date === '未知时间';
    const bUnknown = b.date === '未知时间';
    if (aUnknown || bUnknown) return aUnknown && bUnknown ? 0 : (aUnknown ? 1 : -1);
    return b.date.localeCompare(a.date);
  });
}

export async function getProcessedTalks(): Promise<TalkItem[]> {
  const rawTalks = await getCollection('talks');

  const processed = rawTalks.map((talk: any) => {
    const data = talk.data;
    let tags = [];
    if (Array.isArray(data.tags)) {
      tags = data.tags;
    } else if (typeof data.tags === 'string') {
      tags = data.tags.split(',').map((t: string) => t.trim());
    }
    
    let parsedDate = '未知时间';
    if (data.date) {
      // 同上：UTC getter 保证构建机时区无关
      const formatted = formatDate(data.date);
      if (formatted) parsedDate = formatted;
    }

    let customSlug = talk.slug || talk.id;
    if (data.slug && typeof data.slug === 'string' && data.slug.trim() !== '') {
      customSlug = data.slug.trim();
    }

    // Normalize pre-encoded slugs from frontmatter
    if (customSlug.includes('%')) {
      try {
        customSlug = decodeURIComponent(customSlug);
      } catch (e) {
        // Fallback
      }
    }

    return {
      id: talk.id || customSlug,
      slug: customSlug,
      title: data.title || '日常动态',
      date: parsedDate,
      dateISO: parsedDate.replace(' ', 'T'),
      updated: formatDateOnly(data.updated),
      updatedISO: formatDateOnly(data.updated),
      content: talk.body || '',
      tags,
      location: data.location || '',
      weather: data.weather || '',
      mood: data.mood || '',
      device: data.device || ''
    };
  });

  // Sort descending by date
  return processed.sort((a, b) => {
    const aUnknown = a.date === '未知时间';
    const bUnknown = b.date === '未知时间';
    if (aUnknown || bUnknown) return aUnknown && bUnknown ? 0 : (aUnknown ? 1 : -1);
    return b.date.localeCompare(a.date);
  });
}
