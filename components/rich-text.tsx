import type { RichText as RichTextValue, RichTextMark, RichTextNode } from "@fluentcms/client";
import { Fragment, type ReactNode } from "react";
import type { Image } from "@/lib/media";
import { CmsImage } from "./cms-image";

type Images = Record<string, Image>;

// http, https, mailto and tel, or no scheme. Browsers drop some control characters, so any is refused, and read "\" as "/",
// so two of either at the start name another host.
function safeHref(value: unknown): string | null {
  const href = typeof value === "string" ? value.trim() : "";
  if (!href || /[\u0000-\u001f\u007f]/.test(href) || /^[/\\]{2}/.test(href)) {
    return null;
  }
  const scheme = /^([^/?#:]*):/.exec(href)?.[1];
  return scheme === undefined || /^(https?|mailto|tel)$/i.test(scheme) ? href : null;
}

function text(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function withMark(mark: RichTextMark, children: ReactNode): ReactNode {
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
    // An entry link holds an id and no URL, so only its text shows.
    default:
      return children;
  }
}

function renderNodes(nodes: RichTextNode[] | undefined, images: Images, inline: boolean): ReactNode {
  if (!Array.isArray(nodes)) {
    return null;
  }
  return nodes.map((node, index) => {
    if (!node) {
      return null;
    }
    const marks = Array.isArray(node.marks) ? node.marks : [];
    return <Fragment key={index}>{marks.reduceRight((children, mark) => withMark(mark, children), renderNode(node, images, inline))}</Fragment>;
  });
}

function renderNode(node: RichTextNode, images: Images, inline: boolean): ReactNode {
  switch (node.type) {
    case "text":
      return node.text;
    case "paragraph":
      return <p>{renderNodes(node.content, images, true)}</p>;
    case "heading": {
      // The title of the page is the only h1.
      const level = Math.min(Math.max(Number(node.attrs?.level) || 2, 2), 6);
      const Heading = `h${level}` as "h2" | "h3" | "h4" | "h5" | "h6";
      const size = level === 2 ? "text-2xl" : level === 3 ? "text-xl" : "text-lg";
      return <Heading className={`${size} font-semibold`}>{renderNodes(node.content, images, true)}</Heading>;
    }
    case "bulletList":
      return <ul className="list-disc space-y-1 pl-6">{renderNodes(node.content, images, false)}</ul>;
    case "orderedList":
      return (
        <ol start={typeof node.attrs?.start === "number" ? node.attrs.start : undefined} className="list-decimal space-y-1 pl-6">
          {renderNodes(node.content, images, false)}
        </ol>
      );
    case "listItem":
      return <li>{renderNodes(node.content, images, false)}</li>;
    case "blockquote":
      return <blockquote className="space-y-4 border-l-4 border-gray-300 pl-4 italic">{renderNodes(node.content, images, false)}</blockquote>;
    case "codeBlock":
      return (
        <pre className="overflow-x-auto rounded bg-gray-100 p-4 font-mono text-sm">
          <code>{renderNodes(node.content, images, true)}</code>
        </pre>
      );
    case "horizontalRule":
      return <hr className="border-gray-300" />;
    case "hardBreak":
      return <br />;
    case "media": {
      const image = images[text(node.attrs?.mediaId) ?? ""];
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
      return renderNodes(node.content, images, inline);
  }
}

export function RichText({ value, images }: { value: RichTextValue | null | undefined; images: Images }) {
  if (!value || typeof value !== "object") {
    return null;
  }
  return <div className="space-y-4 leading-7">{renderNodes(value.content, images, false)}</div>;
}
