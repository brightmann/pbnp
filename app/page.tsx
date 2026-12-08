import Link from "next/link";
import PostCard, { type PostCardData } from "@/components/post-card";
import { PAGE_SIZE } from "@/lib/config";
import prisma from "@/lib/prisma";

export const revalidate = 10;

export default async function FeedPage() {
  const [feed, total] = await Promise.all([
    prisma.post.findMany({
      where: { published: true },
      include: {
        author: {
          select: { name: true },
        },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: PAGE_SIZE,
    }),
    prisma.post.count({ where: { published: true } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="stack">
      <h1>Public Feed</h1>
      {feed.length ? (
        feed.map((post: PostCardData) => <PostCard key={post.id} post={post} />)
      ) : (
        <div className="panel">No published posts yet.</div>
      )}
      {totalPages > 1 ? (
        <nav className="pagination" aria-label="Pagination">
          <span />
          <span>
            Page 1 of {totalPages}
          </span>
          <Link className="button secondary" href="/page/2">
            Next
          </Link>
        </nav>
      ) : null}
    </div>
  );
}
