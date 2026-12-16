import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { parse as parseToml } from "smol-toml";
import { formatIsoDate } from "@/lib/format";

const POSTS_DIR = path.join(process.cwd(), "content", "posts");

export type PostFormat = "md" | "mdx";

export interface PostMeta {
  slug: string;
  title: string;
  date: Date | null;
  dateLabel: string;
  draft: boolean;
  format: PostFormat;
}

export interface SerializedPostMeta {
  slug: string;
  title: string;
  dateLabel: string;
}

export interface Post extends PostMeta {
  contentHtml: string | null;
}

interface Frontmatter {
  title?: string;
  date?: string | Date;
  draft?: boolean;
}

function parseFrontmatter(raw: string) {
  if (raw.trimStart().startsWith("+++")) {
    return matter(raw, {
      language: "toml",
      delimiters: "+++",
      engines: { toml: (input: string) => parseToml(input) },
    });
  }
  return matter(raw);
}

function parseDate(value: string | Date | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Converts Hugo shortcodes (`{{< figure >}}`, `{{< youtube >}}`) into HTML.
 *  Image sources resolve relative to `/posts/<slug>/` under `public/`. */
function resolveShortcodes(markdown: string, slug: string): string {
  return markdown
    .replace(/{{<\s*figure\s+([^>]*?)\s*>}}/g, (_match, attrs: string) => {
      const src = attrs.match(/src=["']([^"']+)["']/)?.[1] ?? "";
      const alt = attrs.match(/alt=["']([^"']+)["']/)?.[1] ?? "";
      const width = attrs.match(/width=["']?(\d+)["']?/)?.[1];
      const widthAttr = width ? ` width="${width}"` : "";
      return `<img src="/posts/${slug}/${src}" alt="${alt}"${widthAttr} />`;
    })
    .replace(
      /{{<\s*youtube\s+([\w-]+)\s*>}}/g,
      (_match, id: string) =>
        `<div class="aspect-video"><iframe class="h-full w-full" src="https://www.youtube.com/embed/${id}" title="YouTube video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`,
    );
}

/** Rewrites relative markdown link/image targets to `/posts/<slug>/...`. */
function resolveRelativeLinks(markdown: string, slug: string): string {
  return markdown.replace(
    /(!?\[[^\]]*]\()([^)\s]+)(\))/g,
    (match, pre: string, url: string, post: string) => {
      if (/^(https?:|mailto:|#|\/)/.test(url)) return match;
      return `${pre}/posts/${slug}/${url}${post}`;
    },
  );
}

function loadPostFile(filename: string, includeHtml: boolean): Post {
  const format: PostFormat = filename.endsWith(".mdx") ? "mdx" : "md";
  const slug = filename.replace(/\.(md|mdx)$/, "");
  const raw = fs.readFileSync(path.join(POSTS_DIR, filename), "utf-8");
  const { data, content } = parseFrontmatter(raw);
  const frontmatter = data as Frontmatter;
  const date = parseDate(frontmatter.date);

  let contentHtml: string | null = null;
  if (includeHtml && format === "md") {
    const resolved = resolveRelativeLinks(resolveShortcodes(content, slug), slug);
    contentHtml = marked.parse(resolved, { async: false }) as string;
  }

  return {
    slug,
    title: frontmatter.title ?? slug,
    date,
    dateLabel: formatIsoDate(date),
    draft: frontmatter.draft ?? false,
    format,
    contentHtml,
  };
}

function loadAllPostMetas(): PostMeta[] {
  if (!fs.existsSync(POSTS_DIR)) return [];

  const bySlug = new Map<string, PostMeta>();
  const files = fs
    .readdirSync(POSTS_DIR)
    .filter((file) => !file.startsWith("_") && /\.(md|mdx)$/.test(file));

  for (const file of files) {
    const post = loadPostFile(file, false);
    const existing = bySlug.get(post.slug);
    // If both .md and .mdx exist for the same slug, prefer .mdx.
    if (!existing || post.format === "mdx") {
      bySlug.set(post.slug, post);
    }
  }

  return Array.from(bySlug.values());
}

export async function getAllPosts(): Promise<PostMeta[]> {
  return loadAllPostMetas()
    .filter((post) => !post.draft)
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
}

export async function getSerializedPostMetas(): Promise<SerializedPostMeta[]> {
  const posts = await getAllPosts();
  return posts.map(({ slug, title, dateLabel }) => ({
    slug,
    title,
    dateLabel,
  }));
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  if (slug.startsWith("_")) return null;

  const mdxPath = path.join(POSTS_DIR, `${slug}.mdx`);
  if (fs.existsSync(mdxPath)) {
    const post = loadPostFile(`${slug}.mdx`, false);
    return post.draft ? null : post;
  }

  const mdPath = path.join(POSTS_DIR, `${slug}.md`);
  if (fs.existsSync(mdPath)) {
    const post = loadPostFile(`${slug}.md`, true);
    return post.draft ? null : post;
  }

  return null;
}

export async function getAllPostSlugs(): Promise<string[]> {
  const posts = await getAllPosts();
  return posts.map((post) => post.slug);
}
