import { Component, Show, createMemo, createSignal } from "solid-js"
import { Icon } from "@opencode-ai/ui/icon"
import { Button } from "@opencode-ai/ui/button"
import { Markdown } from "@opencode-ai/ui/markdown"
import { useDialog } from "@opencode-ai/ui/context/dialog"
import { usePromptTemplates } from "@/context/prompt-template"

type ViewMode = "edit" | "preview"

type DialogPromptTemplateEditProps = {
  templateID: string
  templateName: string
  initialContent?: string
  onSave: (id: string, content: string) => void
}

export const DialogPromptTemplateEdit: Component<DialogPromptTemplateEditProps> = (props) => {
  const dialog = useDialog()
  const templates = usePromptTemplates()
  const template = createMemo(() => templates.getById()(props.templateID))
  const originalContent = () => template()?.content ?? ""
  const [content, setContent] = createSignal(props.initialContent ?? originalContent())
  const [viewMode, setViewMode] = createSignal<ViewMode>("edit")

  const handleSave = () => {
    props.onSave(props.templateID, content())
    dialog.close()
  }

  const isModified = () => content() !== originalContent()

  return (
    // Rendered inside the dialog context Portal — own positioning + sizing
    <div class="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[85vw] max-w-6xl h-[80vh] bg-surface-raised-stronger-non-alpha shadow-xl border border-border-base rounded-xl flex flex-col animate-in fade-in zoom-in-95 duration-150">
      {/* Header */}
      <div class="flex items-center gap-3 px-5 h-11 shrink-0 border-b border-border-base">
        <span class="text-16-medium text-text-strong">#{props.templateName}</span>

        <Show when={props.initialContent !== undefined}>
          <span class="text-12-regular text-text-subtle">
            {isModified() ? "Modified from original" : "Same as original"}
          </span>
        </Show>

        <div class="flex-1" />

        {/* Edit / Preview toggle */}
        <div class="flex items-center rounded-md border border-border-base overflow-hidden">
          <button
            class="px-3 py-1 text-12-medium transition-colors"
            classList={{
              "bg-surface-base-active text-text-strong": viewMode() === "edit",
              "text-text-weak hover:text-text-base": viewMode() !== "edit",
            }}
            onClick={() => setViewMode("edit")}
          >
            Edit
          </button>
          <button
            class="px-3 py-1 text-12-medium transition-colors"
            classList={{
              "bg-surface-base-active text-text-strong": viewMode() === "preview",
              "text-text-weak hover:text-text-base": viewMode() !== "preview",
            }}
            onClick={() => setViewMode("preview")}
          >
            Preview
          </button>
        </div>

        <button class="text-text-weak hover:text-text-strong transition-colors" onClick={() => dialog.close()}>
          <Icon name="close" size="small" />
        </button>
      </div>

      {/* Main area */}
      <Show
        when={viewMode() === "edit"}
        fallback={
          <div class="prompt-template-preview flex-1 overflow-auto min-h-0 p-5">
            <Markdown text={content()} class="text-13-regular" />
          </div>
        }
      >
        <textarea
          autofocus
          class="flex-1 min-h-0 w-full resize-none bg-transparent p-5 font-mono text-13-regular text-text-base outline-none placeholder:text-text-subtle"
          value={content()}
          onInput={(e) => setContent(e.currentTarget.value)}
          placeholder="Enter prompt template content..."
        />
      </Show>

      {/* Footer */}
      <div class="flex items-center justify-end gap-2 px-5 py-3 border-t border-border-base shrink-0">
        <Button variant="ghost" onClick={() => dialog.close()}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSave}>
          Save Override
        </Button>
      </div>

      {/* Scoped heading overrides */}
      <style>{`
        .prompt-template-preview [data-component="markdown"] h1 {
          font-size: 20px;
          font-weight: 600;
          color: var(--markdown-heading);
          margin-bottom: 12px;
          margin-top: 16px;
        }
        .prompt-template-preview [data-component="markdown"] h2 {
          font-size: 17px;
          font-weight: 600;
          color: color-mix(in srgb, var(--markdown-heading) 85%, var(--text-strong));
          margin-bottom: 10px;
          margin-top: 14px;
        }
        .prompt-template-preview [data-component="markdown"] h3 {
          font-size: 15px;
          font-weight: 600;
          color: color-mix(in srgb, var(--markdown-heading) 70%, var(--text-strong));
          margin-bottom: 8px;
          margin-top: 12px;
        }
        .prompt-template-preview [data-component="markdown"] h4,
        .prompt-template-preview [data-component="markdown"] h5,
        .prompt-template-preview [data-component="markdown"] h6 {
          font-size: 14px;
          font-weight: 600;
          color: color-mix(in srgb, var(--markdown-heading) 55%, var(--text-strong));
          margin-bottom: 6px;
          margin-top: 10px;
        }
      `}</style>
    </div>
  )
}
