import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";

// Domains allowed to appear in iframe embeds (YouTube, Youku, Videa).
const ALLOWED_IFRAME_HOSTS = [
  "youtube.com",
  "youtube-nocookie.com",
  "youku.com",
  "videa.hu",
];

// rehype-sanitize's default schema, extended to allow iframe embeds.
// Event handlers, scripts and forms stay blocked; iframe src must be https.
const schema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), "iframe"],
  attributes: {
    ...defaultSchema.attributes,
    iframe: [
      "src",
      "width",
      "height",
      "title",
      "frameBorder",
      "allow",
      "allowFullScreen",
      "referrerPolicy",
      "loading",
    ],
  },
  protocols: {
    ...defaultSchema.protocols,
    src: ["https"],
  },
};

type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

function iframeHostAllowed(src: unknown): boolean {
  if (typeof src !== "string") return false;
  try {
    const host = new URL(src).hostname.toLowerCase();
    return ALLOWED_IFRAME_HOSTS.some(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

// Drop any iframe whose src is not on an allowed host (runs after sanitize).
function rehypeIframeAllowlist() {
  return (tree: HastNode) => {
    const walk = (node: HastNode) => {
      if (!node.children) return;
      node.children = node.children.filter((child) => {
        if (child.type === "element" && child.tagName === "iframe") {
          return iframeHostAllowed(child.properties?.src);
        }
        return true;
      });
      node.children.forEach(walk);
    };
    walk(tree);
  };
}

// Upgrade http:// image sources to https:// (runs before sanitize), since
// many sites (e.g. ifengimg.com) serve images over both, and the schema only allows https.
function rehypeUpgradeImgHttps() {
  return (tree: HastNode) => {
    const walk = (node: HastNode) => {
      if (node.type === "element" && node.tagName === "img") {
        const src = node.properties?.src;
        if (typeof src === "string" && src.startsWith("http://")) {
          node.properties!.src = "https://" + src.slice(7);
        }
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

export default function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      rehypePlugins={[rehypeRaw, rehypeUpgradeImgHttps, [rehypeSanitize, schema], rehypeIframeAllowlist]}
    >
      {children}
    </ReactMarkdown>
  );
}
