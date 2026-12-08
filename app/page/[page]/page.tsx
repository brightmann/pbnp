import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PostCard, { type PostCardData } from "@/components/post-card";
import { PAGE_SIZE } from "@/lib/config";
import prisma from "@/lib/prisma";

export const revalidate = 10;

type PaginatedFeedPageProps = {
  params: Promise<{ page: string }>;
};

export default async function PaginatedFeedPage({
  params,
}: PaginatedFeedPageProps) {
  const { page: pageParam } = await params;
  const page = Number(pageParam);

  if (!Number.isInteger(page) || page < 1) {
    notFound();
  }

  if (page === 1) {
    redirect("/");
  }

  const total = await prisma.post.count({ where: { published: true } });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (page > totalPages) {
    notFound();
  }

  const feed = await prisma.post.findMany({
    where: { published: true },
    include: {
      author: {
        select: { name: true },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  return (
    <div className="stack">
      <h1>Public Feed</h1>
      {feed.map((post: PostCardData) => (
        <PostCard key={post.id} post={post} />
      ))}
      <nav className="pagination" aria-label="Pagination">
        <Link
          className="button secondary"
          href={page - 1 === 1 ? "/" : `/page/${page - 1}`}
        >
          Prev
        </Link>
        <span>
          Page {page} of {totalPages}
        </span>
        {page < totalPages ? (
          <Link className="button secondary" href={`/page/${page + 1}`}>
            Next
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
