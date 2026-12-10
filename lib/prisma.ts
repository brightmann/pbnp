// Cloudflare Workers build: a tiny Prisma-compatible data layer on top of `pg`.
// (Prisma 7's query-compiler wasm does not load on Workers; this implements only
// the calls this app makes, with the same shapes, so pages/actions stay unchanged.)
import { Client } from "pg";
import { randomBytes } from "node:crypto";

type Row = Record<string, any>;

async function query(sql: string, params: unknown[] = []): Promise<Row[]> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const client = new Client({ connectionString });
  await client.connect();
  try {
    const res = await client.query(sql, params as any[]);
    return res.rows;
  } finally {
    await client.end().catch(() => {});
  }
}

function cuid() {
  return "c" + Date.now().toString(36) + randomBytes(9).toString("hex");
}

const POST_COLS = `p.id, p.title, p.content, p.published, p.created_at AS "createdAt", p."authorId" AS "authorId", u.name AS a_name, u.email AS a_email`;

function toPost(r: Row) {
  return {
    id: r.id,
    title: r.title,
    content: r.content,
    published: r.published,
    createdAt: r.createdAt,
    authorId: r.authorId,
    author: r.authorId ? { name: r.a_name, email: r.a_email } : null,
  };
}

const prisma = {
  post: {
    async findMany(args: {
      [k: string]: any;
      where?: { published?: boolean; authorId?: string };
      skip?: number;
      take?: number;
    }) {
      const conds: string[] = [];
      const params: unknown[] = [];
      if (args.where?.published !== undefined) {
        params.push(args.where.published);
        conds.push(`p.published = $${params.length}`);
      }
      if (args.where?.authorId !== undefined) {
        params.push(args.where.authorId);
        conds.push(`p."authorId" = $${params.length}`);
      }
      let sql = `SELECT ${POST_COLS} FROM "Post" p LEFT JOIN users u ON u.id = p."authorId"`;
      if (conds.length) sql += ` WHERE ${conds.join(" AND ")}`;
      sql += ` ORDER BY p.created_at DESC, p.id DESC`;
      if (args.take !== undefined) {
        params.push(args.take);
        sql += ` LIMIT $${params.length}`;
      }
      if (args.skip) {
        params.push(args.skip);
        sql += ` OFFSET $${params.length}`;
      }
      return (await query(sql, params)).map(toPost);
    },
    async count(args?: { where?: { published?: boolean } }) {
      const pub = args?.where?.published;
      const rows =
        pub === undefined
          ? await query(`SELECT count(*)::int AS n FROM "Post"`)
          : await query(`SELECT count(*)::int AS n FROM "Post" WHERE published = $1`, [pub]);
      return rows[0].n as number;
    },
    async findUnique(args: {
      [k: string]: any; where: { id: string }; select?: unknown }) {
      const rows = await query(
        `SELECT ${POST_COLS} FROM "Post" p LEFT JOIN users u ON u.id = p."authorId" WHERE p.id = $1`,
        [args.where.id],
      );
      return rows[0] ? toPost(rows[0]) : null;
    },
    async create(args: {
      data: { title: string; content: string; author: { connect: { id: string } } };
    }) {
      const rows = await query(
        `INSERT INTO "Post" (id, title, content, published, "authorId") VALUES ($1,$2,$3,false,$4) RETURNING id`,
        [cuid(), args.data.title, args.data.content, args.data.author.connect.id],
      );
      return rows[0];
    },
    async update(args: {
      where: { id: string };
      data: { title?: string; content?: string; published?: boolean };
    }) {
      const sets: string[] = [];
      const params: unknown[] = [];
      for (const k of ["title", "content", "published"] as const) {
        if (args.data[k] !== undefined) {
          params.push(args.data[k]);
          sets.push(`${k} = $${params.length}`);
        }
      }
      params.push(args.where.id);
      await query(`UPDATE "Post" SET ${sets.join(", ")} WHERE id = $${params.length}`, params);
    },
    async delete(args: { where: { id: string } }) {
      await query(`DELETE FROM "Post" WHERE id = $1`, [args.where.id]);
    },
  },
  user: {
    async upsert(args: {
      [k: string]: any;
      where: { vercelId: string };
      create: { vercelId: string; email?: string; name?: string; image?: string };
    }) {
      const c = args.create;
      const rows = await query(
        `INSERT INTO users (id, vercel_id, name, email, image, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5, now(), now())
         ON CONFLICT (vercel_id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email, image = EXCLUDED.image, updated_at = now()
         RETURNING id, vercel_id AS "vercelId", name, email, image`,
        [cuid(), c.vercelId, c.name ?? null, c.email ?? null, c.image ?? null],
      );
      return rows[0];
    },
  },
};

export default prisma;
