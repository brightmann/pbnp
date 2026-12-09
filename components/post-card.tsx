import Link from "next/link";
import { makeExcerpt } from "@/lib/excerpt";

export type PostCardData = {
  id: string;
  title: string;
  content: string | null;
  author: {
    name: string | null;
  } | null;
};

export default function PostCard({ post }: { post: PostCardData }) {
  const href = `/posts/${post.id}`;
  const excerpt = makeExcerpt(post.content);
  return (
    <article className="post-card">
      <h2>
        <Link href={href}>{post.title}</Link>
      </h2>
      <p className="meta">By {post.author?.name ?? "Unknown author"}</p>
      {excerpt ? <p className="excerpt">{excerpt}</p> : null}
      <p>
        <Link className="read-more" href={href}>
          Read more…
        </Link>
      </p>
    </article>
  );
}
