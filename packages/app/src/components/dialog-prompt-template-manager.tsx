import { For, Show, createSignal } from "solid-js"
import { Dialog } from "@kobalte/core/dialog"
import { Icon } from "@opencode-ai/ui/icon"
import { IconButton } from "@opencode-ai/ui/icon-button"
import { Button } from "@opencode-ai/ui/button"
import { Select } from "@opencode-ai/ui/select"
import { showToast } from "@opencode-ai/ui/toast"
import { Markdown } from "@opencode-ai/ui/markdown"
import { usePromptTemplates } from "@/context/prompt-template"

type ViewMode = "edit" | "preview"

type DialogPromptTemplateManagerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const DialogPromptTemplateManager = (props: DialogPromptTemplateManagerProps) => {
  const templates = usePromptTemplates()

  // Which template is selected in the left list (null = creating new)
  const [selectedID, setSelectedID] = createSignal<string | null>(null)
  // View mode toggle: edit or preview
  const [viewMode, setViewMode] = createSignal<ViewMode>("edit")

  // Edit state for the right panel
  const [editName, setEditName] = createSignal("")
  const [editContent, setEditContent] = createSignal("")
  const [editScope, setEditScope] = createSignal<"global" | "project">("project")

  // New template state
  const [creating, setCreating] = createSignal(false)
  const [newName, setNewName] = createSignal("")
  const [newContent, setNewContent] = createSignal("")
  const [newScope, setNewScope] = createSignal<"global" | "project">("project")

  const scopeOptions = [
    { value: "project" as const, label: "Project" },
    { value: "global" as const, label: "Global" },
  ]

  // Select an existing template → load into right panel
  const selectTemplate = (t: { id: string; name: string; content: string; scope: "global" | "project" }) => {
    setCreating(false)
    setSelectedID(t.id)
    setEditName(t.name)
    setEditContent(t.content)
    setEditScope(t.scope)
    setViewMode("edit")
  }

  // Start creating a new template
  const startCreate = () => {
    setSelectedID(null)
    setCreating(true)
    setNewName("")
    setNewContent("")
    setNewScope("project")
    setViewMode("edit")
  }

  // Save existing template edits
  const handleSave = async () => {
    const id = selectedID()
    if (!id) return
    try {
      await templates.update(id, { name: editName().trim() || undefined, content: editContent(), scope: editScope() })
      showToast({ variant: "success", icon: "circle-check", title: "Template updated" })
    } catch {
      showToast({ variant: "error", icon: "circle-ban-sign", title: "Failed to update template" })
    }
  }

  // Create new template
  const handleCreate = async () => {
    const name = newName().trim()
    if (!name) return
    try {
      const t = await templates.create({ name, content: newContent(), scope: newScope() })
      setCreating(false)
      selectTemplate(t)
      showToast({ variant: "success", icon: "circle-check", title: "Template created" })
    } catch {
      showToast({ variant: "error", icon: "circle-ban-sign", title: "Failed to create template" })
    }
  }

  // Delete a template
  const handleDelete = async (id: string) => {
    try {
      await templates.remove(id)
      if (selectedID() === id) {
        setSelectedID(null)
        setCreating(false)
      }
      showToast({ variant: "success", icon: "circle-check", title: "Template deleted" })
    } catch {
      showToast({ variant: "error", icon: "circle-ban-sign", title: "Failed to delete template" })
    }
  }

  const hasSelection = () => selectedID() !== null || creating()

  const currentScope = () => creating() ? newScope() : editScope()
  const setCurrentScope = (scope: "global" | "project") => {
    if (creating()) setNewScope(scope)
    else setEditScope(scope)
  }

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <Dialog.Overlay class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
      <Dialog.Content class="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-7xl h-[88vh] bg-surface-raised-stronger-non-alpha shadow-xl border border-border-base flex flex-col animate-in fade-in zoom-in-95 duration-150">
        <div class="flex flex-1 min-h-0">
          {/* LEFT COLUMN: Template list */}
          <div class="w-[30%] min-w-[180px] flex flex-col border-r border-border-base">
            <div class="flex items-center justify-between px-4 h-11 shrink-0 border-b border-border-base">
              <span class="text-14-medium text-text-strong">Templates</span>
              <IconButton icon="plus" variant="ghost" size="small" onClick={startCreate} aria-label="New template" />
            </div>

            <div class="flex-1 overflow-auto min-h-0">
              <Show when={templates.templates().length === 0}>
                <div class="flex flex-col items-center justify-center py-12 text-text-weak">
                  <Icon name="prompt" size="large" class="mb-3 opacity-30" />
                  <p class="text-13-regular">No templates yet</p>
                  <p class="text-11-regular text-text-subtle mt-1">Type # in chat to use them</p>
                </div>
              </Show>
              <For each={templates.templates()}>
                {(t) => (
                  <div
                    class="group px-4 py-2.5 border-b border-border-base hover:bg-surface-raised-base-hover transition-colors cursor-pointer"
                    classList={{ "bg-surface-raised-base-hover": selectedID() === t.id }}
                    onClick={() => selectTemplate(t)}
                  >
                    <div class="flex items-center gap-2">
                      <Icon name="prompt" size="small" class="text-icon-warning shrink-0" />
                      <span class="text-13-medium text-text-strong truncate">#{t.name}</span>
                      <span
                        class="text-10-regular text-text-subtle px-1 py-0.5 rounded capitalize shrink-0"
                        classList={{
                          "bg-surface-info-base/20 text-icon-info": t.scope === "global",
                          "bg-surface-warning-base/20 text-icon-warning": t.scope === "project",
                        }}
                      >
                        {t.scope}
                      </span>
                      <div class="ml-auto shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <IconButton
                          icon="trash"
                          variant="ghost"
                          size="small"
                          onClick={(e) => { e.stopPropagation(); handleDelete(t.id) }}
                          aria-label="Delete"
                        />
                      </div>
                    </div>
                    <Show when={t.content}>
                      <p class="text-11-regular text-text-weak mt-1 line-clamp-1 pl-6">{t.content}</p>
                    </Show>
                  </div>
                )}
              </For>
            </div>
          </div>

          {/* RIGHT COLUMN: Editor / Preview */}
          <div class="flex-1 flex flex-col min-h-0">
            {/* Header */}
            <div class="flex items-center gap-3 px-4 h-11 shrink-0 border-b border-border-base">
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

              <Select
                options={scopeOptions}
                current={scopeOptions.find((o) => o.value === currentScope())}
                value={(o: { value: string; label: string }) => o.value}
                label={(o: { value: string; label: string }) => o.label}
                onSelect={(o) => setCurrentScope(o?.value ?? "project")}
                placeholder="Scope"
              />

              <div class="flex-1" />

              <Dialog.CloseButton class="text-text-weak hover:text-text-strong transition-colors">
                <Icon name="close" size="small" />
              </Dialog.CloseButton>
            </div>

            {/* Main area */}
            <Show
              when={hasSelection()}
              fallback={
                <div class="flex-1 flex items-center justify-center text-text-weak text-13-regular">
                  Select a template or create a new one
                </div>
              }
            >
              {/* EDITING existing template */}
              <Show when={selectedID() && !creating()}>
                <Show
                  when={viewMode() === "edit"}
                  fallback={
                    <div class="prompt-template-preview flex-1 overflow-auto min-h-0 p-5">
                      <Markdown text={editContent()} class="text-13-regular" />
                    </div>
                  }
                >
                  <textarea
                    class="flex-1 min-h-0 w-full resize-none bg-transparent p-5 font-mono text-13-regular text-text-base outline-none placeholder:text-text-subtle"
                    value={editContent()}
                    onInput={(e) => setEditContent(e.currentTarget.value)}
                    placeholder="Write your prompt template here..."
                  />
                </Show>

                {/* Footer: plain input — no TextField label overflow */}
                <div class="flex items-center gap-3 px-4 h-11 shrink-0 border-t border-border-base">
                  <input
                    type="text"
                    class="flex-1 bg-transparent text-13-regular text-text-base outline-none placeholder:text-text-subtle h-8 px-2 rounded border border-border-base focus:border-text-interactive-base"
                    placeholder="Template name"
                    value={editName()}
                    onInput={(e) => setEditName(e.currentTarget.value)}
                  />
                  <Button variant="primary" size="small" onClick={handleSave}>
                    Save
                  </Button>
                  <Button variant="ghost" size="small" onClick={() => selectedID() && handleDelete(selectedID()!)} class="text-icon-danger hover:text-icon-danger">
                    Delete
                  </Button>
                </div>
              </Show>

              {/* CREATING new template */}
              <Show when={creating()}>
                <Show
                  when={viewMode() === "edit"}
                  fallback={
                    <div class="prompt-template-preview flex-1 overflow-auto min-h-0 p-5">
                      <Markdown text={newContent()} class="text-13-regular" />
                    </div>
                  }
                >
                  <textarea
                    class="flex-1 min-h-0 w-full resize-none bg-transparent p-5 font-mono text-13-regular text-text-base outline-none placeholder:text-text-subtle"
                    value={newContent()}
                    onInput={(e) => setNewContent(e.currentTarget.value)}
                    placeholder="Write your prompt template here..."
                    autofocus
                  />
                </Show>

                <div class="flex items-center gap-3 px-4 h-11 shrink-0 border-t border-border-base">
                  <input
                    type="text"
                    class="flex-1 bg-transparent text-13-regular text-text-base outline-none placeholder:text-text-subtle h-8 px-2 rounded border border-border-base focus:border-text-interactive-base"
                    placeholder="Template name e.g. review, refactor"
                    value={newName()}
                    onInput={(e) => setNewName(e.currentTarget.value)}
                  />
                  <Button variant="ghost" size="small" onClick={() => setCreating(false)}>
                    Cancel
                  </Button>
                  <Button variant="primary" size="small" onClick={handleCreate} disabled={!newName().trim()}>
                    Create
                  </Button>
                </div>
              </Show>
            </Show>
          </div>
        </div>
      </Dialog.Content>

      {/* Scoped styles: heading colors + sizes for the preview panel */}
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
    </Dialog>
  )
}
