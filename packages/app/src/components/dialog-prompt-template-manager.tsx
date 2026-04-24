import { For, Show, createSignal } from "solid-js"
import { Dialog } from "@kobalte/core/dialog"
import { Icon } from "@opencode-ai/ui/icon"
import { IconButton } from "@opencode-ai/ui/icon-button"
import { Button } from "@opencode-ai/ui/button"
import { TextField } from "@opencode-ai/ui/text-field"
import { Select } from "@opencode-ai/ui/select"
import { showToast } from "@opencode-ai/ui/toast"
import { usePromptTemplates } from "@/context/prompt-template"

type DialogPromptTemplateManagerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const DialogPromptTemplateManager = (props: DialogPromptTemplateManagerProps) => {
  const templates = usePromptTemplates()
  const [creating, setCreating] = createSignal(false)
  const [newName, setNewName] = createSignal("")
  const [newContent, setNewContent] = createSignal("")
  const [newScope, setNewScope] = createSignal<"global" | "project">("project")
  const [editingID, setEditingID] = createSignal<string | null>(null)
  const [editName, setEditName] = createSignal("")
  const [editContent, setEditContent] = createSignal("")
  const [editScope, setEditScope] = createSignal<"global" | "project">("project")

  const scopeOptions = [
    { value: "project" as const, label: "Project" },
    { value: "global" as const, label: "Global" },
  ]

  const handleCreate = async () => {
    const name = newName().trim()
    if (!name) return
    try {
      await templates.create({ name, content: newContent(), scope: newScope() })
      setNewName("")
      setNewContent("")
      setCreating(false)
      showToast({ variant: "success", icon: "circle-check", title: "Template created" })
    } catch {
      showToast({ variant: "error", icon: "circle-ban-sign", title: "Failed to create template" })
    }
  }

  const startEdit = (t: { id: string; name: string; content: string; scope: "global" | "project" }) => {
    setEditingID(t.id)
    setEditName(t.name)
    setEditContent(t.content)
    setEditScope(t.scope)
  }

  const handleEditSave = async () => {
    const id = editingID()
    if (!id) return
    try {
      await templates.update(id, { name: editName().trim() || undefined, content: editContent(), scope: editScope() })
      setEditingID(null)
      showToast({ variant: "success", icon: "circle-check", title: "Template updated" })
    } catch {
      showToast({ variant: "error", icon: "circle-ban-sign", title: "Failed to update template" })
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await templates.remove(id)
      showToast({ variant: "success", icon: "circle-check", title: "Template deleted" })
    } catch {
      showToast({ variant: "error", icon: "circle-ban-sign", title: "Failed to delete template" })
    }
  }

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <Dialog.Overlay class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
      <Dialog.Content class="fixed right-0 top-0 bottom-0 z-50 w-[420px] bg-surface-raised-stronger-non-alpha shadow-lg border-l border-border-base flex flex-col animate-in slide-in-from-right duration-200">
        <div class="flex items-center justify-between px-5 py-4 border-b border-border-base">
          <Dialog.Title class="text-16-medium text-text-strong">Prompt Templates</Dialog.Title>
          <div class="flex items-center gap-2">
            <Show when={!creating() && !editingID()}>
              <IconButton icon="plus" variant="ghost" size="small" onClick={() => setCreating(true)} aria-label="New template" />
            </Show>
            <Dialog.CloseButton class="text-text-weak hover:text-text-strong transition-colors">
              <Icon name="close" size="small" />
            </Dialog.CloseButton>
          </div>
        </div>

        <Show when={creating()}>
          <form
            class="p-5 border-b border-border-base space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              handleCreate()
            }}
          >
            <TextField
              autofocus
              type="text"
              label="Name"
              placeholder="e.g. review, refactor, fix-bugs"
              value={newName()}
              onChange={setNewName}
            />
            <TextField
              multiline
              label="Content"
              placeholder="Template content..."
              value={newContent()}
              onChange={setNewContent}
              class="max-h-32 w-full overflow-y-auto font-mono text-xs"
            />
            <div class="flex items-center gap-3">
              <Select
                options={scopeOptions}
                current={scopeOptions.find((o) => o.value === newScope())}
                value={(o: { value: string; label: string }) => o.value}
                label={(o: { value: string; label: string }) => o.label}
                onSelect={(o) => setNewScope(o?.value ?? "project")}
                placeholder="Scope"
              />
              <div class="flex-1" />
              <Button variant="ghost" size="small" onClick={() => setCreating(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="small" type="submit" disabled={!newName().trim()}>
                Create
              </Button>
            </div>
          </form>
        </Show>

        <Show when={editingID()}>
          <form
            class="p-5 border-b border-border-base space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              handleEditSave()
            }}
          >
            <TextField
              autofocus
              type="text"
              label="Name"
              value={editName()}
              onChange={setEditName}
            />
            <TextField
              multiline
              label="Content"
              value={editContent()}
              onChange={setEditContent}
              class="max-h-32 w-full overflow-y-auto font-mono text-xs"
            />
            <div class="flex items-center gap-3">
              <Select
                options={scopeOptions}
                current={scopeOptions.find((o) => o.value === editScope())}
                value={(o: { value: string; label: string }) => o.value}
                label={(o: { value: string; label: string }) => o.label}
                onSelect={(o) => setEditScope(o?.value ?? "project")}
                placeholder="Scope"
              />
              <div class="flex-1" />
              <Button variant="ghost" size="small" onClick={() => setEditingID(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="small" type="submit">
                Save
              </Button>
            </div>
          </form>
        </Show>

        <div class="flex-1 overflow-auto min-h-0">
          <Show when={templates.templates().length === 0 && !creating()}>
            <div class="flex flex-col items-center justify-center py-16 text-text-weak">
              <Icon name="prompt" size="large" class="mb-3 opacity-30" />
              <p class="text-14-regular">No prompt templates yet</p>
              <p class="text-12-regular text-text-subtle mt-1">Type # in chat to reference templates</p>
            </div>
          </Show>
          <For each={templates.templates()}>
            {(t) => (
              <div class="group px-5 py-3 border-b border-border-base hover:bg-surface-raised-base-hover transition-colors cursor-default">
                <div class="flex items-center gap-2">
                  <Icon name="prompt" size="small" class="text-icon-warning shrink-0" />
                  <span class="text-14-medium text-text-strong">#{t.name}</span>
                  <span
                    class="text-11-regular text-text-subtle px-1.5 py-0.5 rounded capitalize"
                    classList={{
                      "bg-surface-info-base/20 text-icon-info": t.scope === "global",
                      "bg-surface-warning-base/20 text-icon-warning": t.scope === "project",
                    }}
                  >
                    {t.scope}
                  </span>
                  <div class="ml-auto flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <IconButton icon="edit" variant="ghost" size="small" onClick={() => startEdit(t)} aria-label="Edit" />
                    <IconButton icon="trash" variant="ghost" size="small" onClick={() => handleDelete(t.id)} aria-label="Delete" />
                  </div>
                </div>
                <Show when={t.content}>
                  <p class="text-12-regular text-text-weak mt-1.5 line-clamp-2 pl-6">{t.content}</p>
                </Show>
              </div>
            )}
          </For>
        </div>
      </Dialog.Content>
    </Dialog>
  )
}
