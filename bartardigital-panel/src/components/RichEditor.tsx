"use client";

import { useEffect, useMemo, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import Youtube from "@tiptap/extension-youtube";
import { TableKit } from "@tiptap/extension-table";
import { MediaLibraryInline } from "@/components/MediaLibraryInline";
import type { MediaRow } from "@/lib/api";
import { Icon } from "@/components/Icon";

type Mode = "visual" | "html" | "preview";

interface Props {
  value: string;
  onChange: (value: string) => void;
  minHeight?: number;
  label?: string;
}

const ToolButton = ({
  active,
  title,
  children,
  onClick,
  disabled = false,
}: {
  active?: boolean;
  title: string;
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    className={active ? "active" : ""}
    title={title}
    aria-label={title}
    onClick={onClick}
    disabled={disabled}
  >
    {children}
  </button>
);

export function RichEditor({
  value,
  onChange,
  minHeight = 460,
  label = "ویرایشگر محتوا",
}: Props) {
  const [mode, setMode] = useState<Mode>("visual");
  const source = value || "";
  const [showMedia, setShowMedia] = useState(false);
  const [imageAlt, setImageAlt] = useState("");
  const [imageTitle, setImageTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [showLinkTools, setShowLinkTools] = useState(false);
  const [showVideoTools, setShowVideoTools] = useState(false);
  const [imageWidth, setImageWidth] = useState("");

  const extensions = useMemo(
    () => [
      StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] } }),
      Image.configure({
        allowBase64: true,
        inline: false,
        resize: {
          enabled: true,
          directions: ["top", "bottom", "left", "right"],
          minWidth: 50,
          minHeight: 50,
          alwaysPreserveAspectRatio: true,
        },
        HTMLAttributes: { loading: "lazy", decoding: "async" },
      }),
      TextAlign.configure({ types: ["heading", "paragraph", "image"] }),
      Highlight.configure({ multicolor: true }),
      Placeholder.configure({
        placeholder:
          "محتوای حرفه‌ای خود را بنویسید؛ متن، تصویر، جدول، ویدیو و کد اضافه کنید…",
      }),
      Youtube.configure({
        controls: true,
        nocookie: true,
        allowFullscreen: true,
      }),
      TableKit.configure({ table: { resizable: true } }),
    ],
    [],
  );

  const editor = useEditor({
    extensions,
    content: value || "",
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "tiptapCanvas", spellcheck: "true", dir: "rtl" },
    },
    onUpdate: ({ editor: current }) => {
      const html = current.getHTML();
      onChange(html);
    },
    onSelectionUpdate: ({ editor: current }) => {
      if (current.isActive("image")) {
        const attrs = current.getAttributes("image");
        setImageAlt(String(attrs.alt || ""));
        setImageTitle(String(attrs.title || ""));
        setImageWidth(String(attrs.width || ""));
      }
      if (current.isActive("link"))
        setLinkUrl(String(current.getAttributes("link").href || ""));
    },
  });

  useEffect(() => {
    if (!editor || mode !== "visual") return;
    if (editor.getHTML() !== (value || ""))
      editor.commands.setContent(value || "", { emitUpdate: false });
  }, [editor, mode, value]);

  const switchMode = (next: Mode) => {
    if (!editor || next === mode) return;
    let html = source;
    if (mode === "visual") {
      html = editor.getHTML();
      onChange(html);
    }
    if (next === "visual")
      editor.commands.setContent(html || "", { emitUpdate: false });
    setMode(next);
  };

  const applyLink = () => {
    if (!editor) return;
    const url = linkUrl.trim();
    if (!url) editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: url, target: "_blank", rel: "noopener noreferrer" })
        .run();
    setShowLinkTools(false);
  };

  const addYoutube = () => {
    if (!editor || !videoUrl.trim()) return;
    editor.commands.setYoutubeVideo({
      src: videoUrl.trim(),
      width: 720,
      height: 405,
    });
    setVideoUrl("");
    setShowVideoTools(false);
  };

  const insertMedia = (items: MediaRow[]) => {
    if (!editor) return;
    items
      .filter((item) => item.mime_type.startsWith("image/"))
      .forEach((item) => {
        editor
          .chain()
          .focus()
          .setImage({
            src: item.url,
            alt: item.alt_text || item.title || item.file_name,
            title: item.title || item.file_name,
          })
          .run();
      });
    setShowMedia(false);
  };

  const words = (mode === "html" ? source : editor?.getText() || "")
    .replace(/<[^>]+>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <section className="enterpriseEditor">
      <header className="enterpriseEditorHead">
        <div>
          <small>ویرایشگر محتوا</small>
          <h3>{label}</h3>
        </div>
        <div className="editorModeTabs">
          <button
            type="button"
            className={mode === "visual" ? "active" : ""}
            onClick={() => switchMode("visual")}
          >
            دیداری
          </button>
          <button
            type="button"
            className={mode === "html" ? "active" : ""}
            onClick={() => switchMode("html")}
          >
            کد HTML
          </button>
          <button
            type="button"
            className={mode === "preview" ? "active" : ""}
            onClick={() => switchMode("preview")}
          >
            پیش‌نمایش
          </button>
        </div>
      </header>

      {mode === "visual" && editor ? (
        <>
          <div className="tiptapToolbar">
            <select
              aria-label="نوع پاراگراف"
              value={
                editor.isActive("heading", { level: 1 })
                  ? "h1"
                  : editor.isActive("heading", { level: 2 })
                    ? "h2"
                    : editor.isActive("heading", { level: 3 })
                      ? "h3"
                      : editor.isActive("heading", { level: 4 })
                        ? "h4"
                        : "p"
              }
              onChange={(event) => {
                const next = event.target.value;
                if (next === "p") editor.chain().focus().setParagraph().run();
                else
                  editor
                    .chain()
                    .focus()
                    .toggleHeading({
                      level: Number(next.slice(1)) as 1 | 2 | 3 | 4 | 5 | 6,
                    })
                    .run();
              }}
            >
              <option value="p">پاراگراف</option>
              <option value="h1">عنوان ۱</option>
              <option value="h2">عنوان ۲</option>
              <option value="h3">عنوان ۳</option>
              <option value="h4">عنوان ۴</option>
            </select>
            <span className="toolGroup">
              <ToolButton
                title="ضخیم"
                active={editor.isActive("bold")}
                onClick={() => editor.chain().focus().toggleBold().run()}
              >
                <b>B</b>
              </ToolButton>
              <ToolButton
                title="مورب"
                active={editor.isActive("italic")}
                onClick={() => editor.chain().focus().toggleItalic().run()}
              >
                <i>I</i>
              </ToolButton>
              <ToolButton
                title="زیرخط"
                active={editor.isActive("underline")}
                onClick={() => editor.chain().focus().toggleUnderline().run()}
              >
                <u>U</u>
              </ToolButton>
              <ToolButton
                title="خط‌خورده"
                active={editor.isActive("strike")}
                onClick={() => editor.chain().focus().toggleStrike().run()}
              >
                <s>S</s>
              </ToolButton>
              <ToolButton
                title="هایلایت"
                active={editor.isActive("highlight")}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .toggleHighlight({ color: "#fff2a8" })
                    .run()
                }
              >
                ▰
              </ToolButton>
            </span>
            <span className="toolGroup">
              <ToolButton
                title="لیست نقطه‌ای"
                active={editor.isActive("bulletList")}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
              >
                • لیست
              </ToolButton>
              <ToolButton
                title="لیست شماره‌ای"
                active={editor.isActive("orderedList")}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
              >
                ۱. لیست
              </ToolButton>
              <ToolButton
                title="نقل قول"
                active={editor.isActive("blockquote")}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
              >
                <Icon name="quote" />
              </ToolButton>
              <ToolButton
                title="بلوک کد"
                active={editor.isActive("codeBlock")}
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              >
                {"</>"}
              </ToolButton>
            </span>
            <span className="toolGroup">
              <ToolButton
                title="راست‌چین"
                active={editor.isActive({ textAlign: "right" })}
                onClick={() =>
                  editor.chain().focus().setTextAlign("right").run()
                }
              >
                <Icon name="alignRight" />
              </ToolButton>
              <ToolButton
                title="وسط‌چین"
                active={editor.isActive({ textAlign: "center" })}
                onClick={() =>
                  editor.chain().focus().setTextAlign("center").run()
                }
              >
                <Icon name="alignCenter" />
              </ToolButton>
              <ToolButton
                title="چپ‌چین"
                active={editor.isActive({ textAlign: "left" })}
                onClick={() =>
                  editor.chain().focus().setTextAlign("left").run()
                }
              >
                <Icon name="alignLeft" />
              </ToolButton>
              <ToolButton
                title="لینک"
                active={editor.isActive("link")}
                onClick={() => setShowLinkTools((current) => !current)}
              >
                <Icon name="link" />
              </ToolButton>
            </span>
            <span className="toolGroup">
              <ToolButton
                title="افزودن جدول"
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                    .run()
                }
              >
                <Icon name="table" /> جدول
              </ToolButton>
              <ToolButton
                title="افزودن سطر"
                disabled={!editor.can().addRowAfter()}
                onClick={() => editor.chain().focus().addRowAfter().run()}
              >
                <Icon name="plus" /> سطر
              </ToolButton>
              <ToolButton
                title="افزودن ستون"
                disabled={!editor.can().addColumnAfter()}
                onClick={() => editor.chain().focus().addColumnAfter().run()}
              >
                <Icon name="plus" /> ستون
              </ToolButton>
              <ToolButton
                title="حذف جدول"
                disabled={!editor.can().deleteTable()}
                onClick={() => editor.chain().focus().deleteTable().run()}
              >
                <Icon name="trash" /> جدول
              </ToolButton>
            </span>
            <span className="toolGroup">
              <ToolButton
                title="افزودن رسانه"
                onClick={() => setShowMedia((current) => !current)}
              >
                <Icon name="image" /> رسانه
              </ToolButton>
              <ToolButton
                title="ویدیو YouTube"
                onClick={() => setShowVideoTools((current) => !current)}
              >
                <Icon name="play" /> ویدیو
              </ToolButton>
              <ToolButton
                title="خط جداکننده"
                onClick={() => editor.chain().focus().setHorizontalRule().run()}
              >
                —
              </ToolButton>
            </span>
            <span className="toolGroup">
              <ToolButton
                title="بازگشت"
                disabled={!editor.can().undo()}
                onClick={() => editor.chain().focus().undo().run()}
              >
                <Icon name="undo" />
              </ToolButton>
              <ToolButton
                title="انجام مجدد"
                disabled={!editor.can().redo()}
                onClick={() => editor.chain().focus().redo().run()}
              >
                <Icon name="redo" />
              </ToolButton>
              <ToolButton
                title="پاک‌سازی قالب"
                onClick={() =>
                  editor.chain().focus().clearNodes().unsetAllMarks().run()
                }
              >
                پاک‌سازی
              </ToolButton>
            </span>
          </div>
          {showLinkTools ? (
            <div className="editorInlineTool">
              <b>لینک</b>
              <input
                dir="ltr"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://"
              />
              <button type="button" className="primary" onClick={applyLink}>
                اعمال لینک
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setLinkUrl("");
                  if (editor)
                    editor
                      .chain()
                      .focus()
                      .extendMarkRange("link")
                      .unsetLink()
                      .run();
                  setShowLinkTools(false);
                }}
              >
                حذف لینک
              </button>
            </div>
          ) : null}
          {showVideoTools ? (
            <div className="editorInlineTool">
              <b>ویدیوی YouTube</b>
              <input
                dir="ltr"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
              />
              <button type="button" className="primary" onClick={addYoutube}>
                درج ویدیو
              </button>
            </div>
          ) : null}
          {editor.isActive("image") ? (
            <div className="imageAttributeBar">
              <b>تنظیمات تصویر انتخاب‌شده</b>
              <label>
                Alt
                <input
                  value={imageAlt}
                  onChange={(event) => {
                    setImageAlt(event.target.value);
                    editor
                      .chain()
                      .focus()
                      .updateAttributes("image", { alt: event.target.value })
                      .run();
                  }}
                />
              </label>
              <label>
                Title
                <input
                  value={imageTitle}
                  onChange={(event) => {
                    setImageTitle(event.target.value);
                    editor
                      .chain()
                      .focus()
                      .updateAttributes("image", { title: event.target.value })
                      .run();
                  }}
                />
              </label>
              <label>
                عرض (px)
                <input
                  type="number"
                  min="50"
                  max="1600"
                  value={imageWidth}
                  onChange={(event) => {
                    setImageWidth(event.target.value);
                    editor
                      .chain()
                      .focus()
                      .updateAttributes("image", {
                        width: event.target.value
                          ? Number(event.target.value)
                          : null,
                      })
                      .run();
                  }}
                />
              </label>
              <small>
                هم با عدد و هم با دستگیره‌های تصویر می‌توانید اندازه را تغییر
                دهید.
              </small>
            </div>
          ) : null}
          {showMedia ? (
            <div className="editorInlineMedia">
              <MediaLibraryInline multiple onUse={insertMedia} compact />
            </div>
          ) : null}
          <EditorContent editor={editor} style={{ minHeight }} />
        </>
      ) : mode === "html" ? (
        <div className="sourceEditorWrap">
          <div className="sourceEditorHint">
            <b>ویرایش مستقیم HTML</b>
            <span>
              کد HTML را تغییر دهید؛ با بازگشت به حالت دیداری، خروجی رندر
              می‌شود.
            </span>
          </div>
          <textarea
            dir="ltr"
            spellCheck={false}
            className="htmlSourceEditor"
            style={{ minHeight }}
            value={source}
            onChange={(event) => {
              onChange(event.target.value);
            }}
          />
        </div>
      ) : (
        <div
          className="editorPreview"
          style={{ minHeight }}
          dangerouslySetInnerHTML={{ __html: source }}
        />
      )}

      <footer className="editorStatus">
        <span>
          {mode === "visual"
            ? "ویرایشگر دیداری و بلوکی"
            : mode === "html"
              ? "ویرایشگر کد HTML"
              : "پیش‌نمایش خروجی"}
        </span>
        <span>
          {words.toLocaleString("fa-IR")} واژه ·{" "}
          {(mode === "html"
            ? source.length
            : editor?.getHTML().length || 0
          ).toLocaleString("fa-IR")}{" "}
          نویسه
        </span>
      </footer>
    </section>
  );
}
