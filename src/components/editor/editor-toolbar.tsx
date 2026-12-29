"use client";

import type { Editor } from "@tiptap/react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Undo2,
  Redo2,
  Link as LinkIcon,
  Unlink,
} from "lucide-react";

type EditorToolbarProps = {
  editor: Editor | null;
  editable: boolean;
};

export default function EditorToolbar({
  editor,
  editable,
}: EditorToolbarProps) {
  if (!editor) return null;
  const activeEditor = editor;

  const buttonClass = (active: boolean) =>
    `flex h-9 w-9 items-center justify-center rounded-md transition ${
      active
        ? "bg-zinc-200 text-zinc-900"
        : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
    }`;

  function addLink() {
    const previousUrl = activeEditor.getAttributes("link").href || "";
    const url = window.prompt("Enter URL", previousUrl);

    if (url === null) return;

    if (url.trim() === "") {
      activeEditor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    let safeUrl = url.trim();

    if (!/^https?:\/\//i.test(safeUrl)) {
      safeUrl = `https://${safeUrl}`;
    }

    try {
      const parsed = new URL(safeUrl);

      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Unsupported URL protocol");
      }

      activeEditor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: parsed.toString() })
        .run();
    } catch {
      window.alert("Please enter a valid HTTP or HTTPS URL.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200 bg-white px-3 py-2">
      <button
        type="button"
        disabled={!editable || !activeEditor.can().undo()}
        onClick={() => activeEditor.chain().focus().undo().run()}
        className={buttonClass(false)}
        title="Undo"
      >
        <Undo2 size={17} />
      </button>

      <button
        type="button"
        disabled={!editable || !activeEditor.can().redo()}
        onClick={() => activeEditor.chain().focus().redo().run()}
        className={buttonClass(false)}
        title="Redo"
      >
        <Redo2 size={17} />
      </button>

      <span className="mx-1 h-5 w-px bg-zinc-200" />

      <button
        type="button"
        disabled={!editable}
        onClick={() => activeEditor.chain().focus().toggleBold().run()}
        className={buttonClass(activeEditor.isActive("bold"))}
        title="Bold"
      >
        <Bold size={17} />
      </button>

      <button
        type="button"
        disabled={!editable}
        onClick={() => activeEditor.chain().focus().toggleItalic().run()}
        className={buttonClass(activeEditor.isActive("italic"))}
        title="Italic"
      >
        <Italic size={17} />
      </button>

      <button
        type="button"
        disabled={!editable}
        onClick={() => activeEditor.chain().focus().toggleUnderline().run()}
        className={buttonClass(activeEditor.isActive("underline"))}
        title="Underline"
      >
        <Underline size={17} />
      </button>

      <button
        type="button"
        disabled={!editable}
        onClick={() => activeEditor.chain().focus().toggleStrike().run()}
        className={buttonClass(activeEditor.isActive("strike"))}
        title="Strikethrough"
      >
        <Strikethrough size={17} />
      </button>

      <span className="mx-1 h-5 w-px bg-zinc-200" />

      <button
        type="button"
        disabled={!editable}
        onClick={() => activeEditor.chain().focus().toggleHeading({ level: 1 }).run()}
        className={buttonClass(activeEditor.isActive("heading", { level: 1 }))}
        title="Heading 1"
      >
        <Heading1 size={18} />
      </button>

      <button
        type="button"
        disabled={!editable}
        onClick={() => activeEditor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={buttonClass(activeEditor.isActive("heading", { level: 2 }))}
        title="Heading 2"
      >
        <Heading2 size={18} />
      </button>

      <span className="mx-1 h-5 w-px bg-zinc-200" />

      <button
        type="button"
        disabled={!editable}
        onClick={() => activeEditor.chain().focus().toggleBulletList().run()}
        className={buttonClass(activeEditor.isActive("bulletList"))}
        title="Bullet list"
      >
        <List size={18} />
      </button>

      <button
        type="button"
        disabled={!editable}
        onClick={() => activeEditor.chain().focus().toggleOrderedList().run()}
        className={buttonClass(activeEditor.isActive("orderedList"))}
        title="Numbered list"
      >
        <ListOrdered size={18} />
      </button>

      <button
        type="button"
        disabled={!editable}
        onClick={() => activeEditor.chain().focus().toggleBlockquote().run()}
        className={buttonClass(activeEditor.isActive("blockquote"))}
        title="Quote"
      >
        <Quote size={17} />
      </button>

      <span className="mx-1 h-5 w-px bg-zinc-200" />

      <button
        type="button"
        disabled={!editable}
        onClick={addLink}
        className={buttonClass(activeEditor.isActive("link"))}
        title="Add link"
      >
        <LinkIcon size={17} />
      </button>

      <button
        type="button"
        disabled={!editable || !activeEditor.isActive("link")}
        onClick={() =>
          activeEditor.chain().focus().extendMarkRange("link").unsetLink().run()
        }
        className={buttonClass(false)}
        title="Remove link"
      >
        <Unlink size={17} />
      </button>
    </div>
  );
}
