import { BlogShell } from "@/components/blog-shell";
import { getSerializedPosts } from "@/lib/posts";

export const revalidate = 60;

export default async function Home() {
  const posts = await getSerializedPosts();
  return <BlogShell posts={posts} />;
}
