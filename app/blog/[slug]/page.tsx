import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogShell } from "@/components/blog-shell";
import {
  getAllPostSlugs,
  getPostBySlug,
  getSerializedPosts,
} from "@/lib/posts";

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
  const posts = await getSerializedPosts();

  if (!posts.some((post) => post.slug === slug)) notFound();

  return <BlogShell posts={posts} initialSlug={slug} />;
}
