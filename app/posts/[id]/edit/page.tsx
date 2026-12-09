import Link from "next/link";
import { notFound } from "next/navigation";
import { updatePost } from "@/app/actions";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditPage({ params }: EditPageProps) {
  const { id } = await params;
  const [user, post] = await Promise.all([
    getCurrentUser(),
    prisma.post.findUnique({ where: { id } }),
  ]);

  if (!post) {
    notFound();
  }

  if (!user || user.id !== post.authorId) {
    return (
      <div className="panel">
        <h1>Edit Post</h1>
        <p>You need to be signed in as the author to edit this post.</p>
      </div>
    );
  }

  return (
    <div className="panel">
      <form action={updatePost.bind(null, post.id)} className="form">
        <h1>Edit Post</h1>
        <label className="field">
          <span>Title</span>
          <input autoFocus name="title" defaultValue={post.title} required />
        </label>
        <label className="field">
          <span>Content</span>
          <textarea name="content" defaultValue={post.content ?? ""} required />
        </label>
        <div className="actions">
          <button type="submit">Save</button>
          <Link className="button secondary" href={`/posts/${post.id}`}>
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
