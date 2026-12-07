import type { Section } from "@/lib/types";

/** A field in a section's form (admin post editor). */
export interface FieldDef {
  key: string;
  label: string;
  type: "text" | "textarea" | "image" | "link" | "select" | "toggle" | "list";
  help?: string;
  placeholder?: string;
  options?: [value: string, label: string][];
  /** list: the fields of one item, and how an item is named in the list ("{q}") */
  fields?: FieldDef[];
  itemLabel?: string;
}

export interface SectionDef {
  type: string;
  name: string;
  description: string;
  fields: FieldDef[];
  /** Values a new section starts with */
  start?: Record<string, unknown>;
}

const TEXT_HELP = 'Empty line = new paragraph. Lines starting with "- " make a list. **bold**, [link text](https://…).';

/** Section types of blog posts. The API accepts exactly these (stakeforall-be/src/routes/blog.ts, SECTION_TYPES). */
export const SECTION_DEFS: SectionDef[] = [
  {
    type: "text",
    name: "Text",
    description: "A heading and paragraphs. The main building block.",
    fields: [
      { key: "heading", label: "Heading", type: "text", help: "Optional. Shown in the table of contents." },
      { key: "body", label: "Text", type: "textarea", help: TEXT_HELP },
    ],
  },
  {
    type: "image",
    name: "Image",
    description: "A picture with an optional caption.",
    fields: [
      { key: "url", label: "Picture", type: "image", help: "Upload one, pick one from the library, or paste an https:// address." },
      { key: "alt", label: "Description for screen readers", type: "text" },
      { key: "caption", label: "Caption", type: "text" },
      { key: "wide", label: "Wider than the text", type: "toggle" },
    ],
  },
  {
    type: "quote",
    name: "Quote",
    description: "A large quote, with who said it.",
    fields: [
      { key: "quote", label: "Quote", type: "textarea" },
      { key: "by", label: "Who said it", type: "text" },
    ],
  },
  {
    type: "points",
    name: "Key points",
    description: "Two to six short points side by side, e.g. lessons learned.",
    fields: [
      { key: "heading", label: "Heading", type: "text" },
      {
        key: "items",
        label: "Points",
        type: "list",
        itemLabel: "{title}",
        fields: [
          { key: "title", label: "Title", type: "text" },
          { key: "text", label: "Text", type: "textarea" },
        ],
      },
    ],
    start: { items: [{ title: "", text: "" }, { title: "", text: "" }] },
  },
  {
    type: "stats",
    name: "Numbers",
    description: "Big numbers with a short label, e.g. results of a sprint.",
    fields: [
      { key: "heading", label: "Heading", type: "text" },
      {
        key: "items",
        label: "Numbers",
        type: "list",
        itemLabel: "{value} {label}",
        fields: [
          { key: "value", label: "Number", type: "text", placeholder: "1,200" },
          { key: "label", label: "Label", type: "text", placeholder: "signups in 6 weeks" },
        ],
      },
    ],
    start: { items: [{ value: "", label: "" }, { value: "", label: "" }, { value: "", label: "" }] },
  },
  {
    type: "faq",
    name: "Questions and answers",
    description: "Questions that open to show the answer.",
    fields: [
      { key: "heading", label: "Heading", type: "text" },
      {
        key: "items",
        label: "Questions",
        type: "list",
        itemLabel: "{q}",
        fields: [
          { key: "q", label: "Question", type: "text" },
          { key: "a", label: "Answer", type: "textarea" },
        ],
      },
    ],
    start: { heading: "Questions", items: [{ q: "", a: "" }] },
  },
  {
    type: "cta",
    name: "Call to action",
    description: "A coloured box with a button, e.g. “Join Stakeforall”.",
    fields: [
      { key: "heading", label: "Heading", type: "text" },
      { key: "text", label: "Text", type: "textarea" },
      { key: "button", label: "Button text", type: "text" },
      { key: "url", label: "Button link", type: "link", placeholder: "/#join", help: "A page on the site (/our-projects) or a full https:// address." },
      { key: "style", label: "Colour", type: "select", options: [["lime", "Lime"], ["dark", "Black"]] },
    ],
    start: { heading: "Want to build with us?", button: "Join Stakeforall", url: "/#join", style: "lime" },
  },
];

export const SECTION_BY_TYPE = Object.fromEntries(SECTION_DEFS.map((d) => [d.type, d])) as Record<string, SectionDef>;

export const newSectionId = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");

export function newSection(type: string): Section {
  return { id: newSectionId(), type, data: structuredClone(SECTION_BY_TYPE[type]?.start ?? {}) };
}

/** A new post starts with two text sections. */
export const starterSections = (): Section[] => [newSection("text"), newSection("text")];

/** "{q}" → the item's question, for the names in a list. */
export const fillLabel = (tpl: string | undefined, item: Record<string, unknown>) =>
  (tpl ?? "").replace(/\{(\w+)\}/g, (_, k: string) => String(item[k] ?? "")).trim();
