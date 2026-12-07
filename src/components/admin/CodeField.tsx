"use client";

import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { json } from "@codemirror/lang-json";
import { EditorView } from "@codemirror/view";
import dynamic from "next/dynamic";

// The editor only runs in the browser.
const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-full animate-pulse bg-paper" /> });

const LANGS = { html: [html(), EditorView.lineWrapping], css: [css()], json: [json()] };

/** A code editor for the post's HTML, CSS or JSON-LD (the HouseholdMe editor uses the same). */
export function CodeField({
  lang,
  value,
  onChange,
  placeholder,
  readOnly,
  label,
  onReady,
}: {
  lang: keyof typeof LANGS;
  value: string;
  onChange?: (v: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  label: string;
  /** The editor, once it exists: lets the post editor insert text at the cursor. */
  onReady?: (view: EditorView) => void;
}) {
  return (
    <div className="h-[calc(100vh-17rem)] min-h-80 overflow-hidden rounded-2xl bg-white text-[13px] ring-1 ring-line [&_.cm-editor]:h-full [&_.cm-theme]:h-full" aria-label={label}>
      <CodeMirror
        value={value}
        height="100%"
        extensions={LANGS[lang]}
        placeholder={placeholder}
        readOnly={readOnly}
        editable={!readOnly}
        basicSetup={{ foldGutter: true, highlightActiveLine: !readOnly }}
        onChange={onChange}
        onCreateEditor={onReady}
      />
    </div>
  );
}
