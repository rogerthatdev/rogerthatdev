import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllPostSlugs, getPostBySlug } from "@/lib/posts";

const ARTICLE_PROSE_CLASS =
  "prose prose-slate mt-10 max-w-none border-t border-slate-200 pt-10 prose-headings:font-bold prose-headings:text-slate-900 prose-a:text-slate-900";

export async function generateStaticParams() {
  const slugs = await getAllPostSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  return {
    title: post ? `${post.title} — rogerthat.dev` : "rogerthat.dev",
  };
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) notFound();

  if (post.format === "mdx") {
    const { default: MdxContent } = await import(
      `@/content/posts/${post.slug}.mdx`
    );
    return (
      <article className={ARTICLE_PROSE_CLASS}>
        <MdxContent />
      </article>
    );
  }

  return (
    <article
      className={ARTICLE_PROSE_CLASS}
      dangerouslySetInnerHTML={{ __html: post.contentHtml ?? "" }}
    />
  );
}
