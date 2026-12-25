import type { RichText as RichTextValue, RichTextMark, RichTextNode } from "@fluentcms/client";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { safeHref } from "@/lib/href";
import type { Image } from "@/lib/media";
import { headingIds } from "@/lib/rich-text";
import { CmsImage } from "./cms-image";

interface Context {
  images: Record<string, Image>;
  // The path of each linked entry by its id, and the `id` of each heading.
  links: Record<string, string>;
  headings: Map<RichTextNode, string>;
}

function text(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function withMark(mark: RichTextMark, children: ReactNode, context: Context): ReactNode {
  switch (mark?.type) {
    case "bold":
      return <strong>{children}</strong>;
    case "italic":
      return <em>{children}</em>;
    case "underline":
      return <u>{children}</u>;
    case "strike":
      return <s>{children}</s>;
    case "code":
      return <code className="rounded bg-gray-100 px-1 font-mono text-[0.9em]">{children}</code>;
    case "link": {
      const href = safeHref(mark.attrs?.href);
      if (!href) {
        return children;
      }
      const newTab = mark.attrs?.target === "_blank";
      return (
        <a
          href={href}
          title={text(mark.attrs?.title)}
          target={newTab ? "_blank" : undefined}
          rel={newTab ? "noopener noreferrer" : undefined}
          className="text-blue-700 underline"
        >
          {children}
        </a>
      );
    }
    case "entryLink": {
      const path = context.links[text(mark.attrs?.entryId)?.toLowerCase() ?? ""];
      return path ? (
        <Link href={path} className="text-blue-700 underline">
          {children}
        </Link>
      ) : (
        children
      );
    }
    default:
      return children;
  }
}

function renderNodes(nodes: RichTextNode[] | undefined, context: Context, inline: boolean): ReactNode {
  if (!Array.isArray(nodes)) {
    return null;
  }
  return nodes.map((node, index) => {
    if (!node) {
      return null;
    }
    const marks = Array.isArray(node.marks) ? node.marks : [];
    return <Fragment key={index}>{marks.reduceRight((children, mark) => withMark(mark, children, context), renderNode(node, context, inline))}</Fragment>;
  });
}

function renderNode(node: RichTextNode, context: Context, inline: boolean): ReactNode {
  switch (node.type) {
    case "text":
      return node.text;
    case "paragraph":
      return <p>{renderNodes(node.content, context, true)}</p>;
    case "heading": {
      // The title of the page is the only h1.
      const level = Math.min(Math.max(Number(node.attrs?.level) || 2, 2), 6);
      const Heading = `h${level}` as "h2" | "h3" | "h4" | "h5" | "h6";
      const size = level === 2 ? "text-2xl" : level === 3 ? "text-xl" : "text-lg";
      return <Heading id={context.headings.get(node)} className={`${size} font-semibold`}>{renderNodes(node.content, context, true)}</Heading>;
    }
    case "bulletList":
      return <ul className="list-disc space-y-1 pl-6">{renderNodes(node.content, context, false)}</ul>;
    case "orderedList":
      return (
        <ol start={typeof node.attrs?.start === "number" ? node.attrs.start : undefined} className="list-decimal space-y-1 pl-6">
          {renderNodes(node.content, context, false)}
        </ol>
      );
    case "listItem":
      return <li>{renderNodes(node.content, context, false)}</li>;
    case "blockquote":
      return <blockquote className="space-y-4 border-l-4 border-gray-300 pl-4 italic">{renderNodes(node.content, context, false)}</blockquote>;
    case "codeBlock":
      return (
        <pre className="overflow-x-auto rounded bg-gray-100 p-4 font-mono text-sm">
          <code>{renderNodes(node.content, context, true)}</code>
        </pre>
      );
    case "horizontalRule":
      return <hr className="border-gray-300" />;
    case "hardBreak":
      return <br />;
    case "media": {
      const image = context.images[text(node.attrs?.mediaId) ?? ""];
      if (!image) {
        return null;
      }
      const element = (
        <CmsImage
          image={image}
          alt={text(node.attrs?.alt)}
          title={text(node.attrs?.title)}
          className={inline ? "inline h-auto max-w-full" : "h-auto w-full rounded"}
        />
      );
      return inline ? element : <figure>{element}</figure>;
    }
    case "inlineBlock": {
      const data = node.attrs?.data as Record<string, unknown> | undefined;
      const callout = node.attrs?.blockType === "callout" ? text(data?.text) : undefined;
      if (!callout) {
        return null;
      }
      const Callout = inline ? "span" : "aside";
      return <Callout className="block whitespace-pre-line rounded border-l-4 border-amber-400 bg-amber-50 p-4">{callout}</Callout>;
    }
    default:
      return renderNodes(node.content, context, inline);
  }
}

type Props = { value: RichTextValue | null | undefined; images: Record<string, Image>; links: Record<string, string> };

export function RichText({ value, images, links }: Props) {
  if (!value || typeof value !== "object") {
    return null;
  }
  return <div className="space-y-4 leading-7">{renderNodes(value.content, { images, links, headings: headingIds(value) }, false)}</div>;
}
