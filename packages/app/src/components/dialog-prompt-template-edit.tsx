import { Component, Show, createMemo, createSignal } from "solid-js"
import { Dialog } from "@opencode-ai/ui/dialog"
import { useDialog } from "@opencode-ai/ui/context/dialog"
import { Button } from "@opencode-ai/ui/button"
import { TextField } from "@opencode-ai/ui/text-field"
import { usePromptTemplates } from "@/context/prompt-template"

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

  const handleSave = () => {
    props.onSave(props.templateID, content())
    dialog.close()
  }

  const isModified = () => content() !== originalContent()

  return (
    <Dialog title={`#${props.templateName}`} fit>
      <div class="flex flex-col gap-5 p-5 pt-0">
        <Show when={props.initialContent !== undefined}>
          <div class="text-12-regular text-text-subtle px-0.5">
            {isModified() ? "Modified from original template" : "Same as original template"}
          </div>
        </Show>
        <TextField
          autofocus
          multiline
          label="Content"
          value={content()}
          onChange={setContent}
          placeholder="Enter prompt template content..."
          class="max-h-64 w-full overflow-y-auto font-mono text-xs"
        />
        <div class="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={() => dialog.close()}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave}>
            Save Override
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
