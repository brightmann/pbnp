import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "@/lib/markdown";
import { deletePost, publishPost } from "@/app/actions";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

type PostPageProps = {
  params: Promise<{ id: string }>;
};

export default async function PostPage({ params }: PostPageProps) {
  const { id } = await params;
  const [user, post] = await Promise.all([
    getCurrentUser(),
    prisma.post.findUnique({
      where: { id },
      include: {
        author: {
          select: { name: true, email: true },
        },
      },
    }),
  ]);

  if (!post) {
    notFound();
  }

  const postBelongsToUser = user?.id === post.authorId;
  if (!post.published && !postBelongsToUser) notFound();
  const title = post.published ? post.title : `${post.title} (Draft)`;

  return (
    <article className="panel">
      <h1>{title}</h1>
      <p className="meta">By {post.author?.name ?? "Unknown author"}</p>
      {post.content ? <Markdown>{post.content}</Markdown> : null}
      {postBelongsToUser ? (
        <div className="actions">
          <Link className="button" href={`/posts/${post.id}/edit`}>
            Edit
          </Link>
          {!post.published ? (
            <form action={publishPost.bind(null, post.id)}>
              <button type="submit">Publish</button>
            </form>
          ) : null}
          <form action={deletePost.bind(null, post.id)}>
            <button className="secondary" type="submit">
              Delete
            </button>
          </form>
        </div>
      ) : null}
    </article>
  );
}
