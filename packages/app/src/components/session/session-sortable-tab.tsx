import { createMemo, Show } from "solid-js"
import type { JSX } from "solid-js"
import { createSortable } from "@thisbeyond/solid-dnd"
import { FileIcon } from "@opencode-ai/ui/file-icon"
import { Icon } from "@opencode-ai/ui/icon"
import { IconButton } from "@opencode-ai/ui/icon-button"
import { TooltipKeybind } from "@opencode-ai/ui/tooltip"
import { Tabs } from "@opencode-ai/ui/tabs"
import { getFilename } from "@opencode-ai/core/util/path"
import { useFile } from "@/context/file"
import { useTerminal } from "@/context/terminal"
import { isDefaultTitle as isDefaultTerminalTitle } from "@/context/terminal-title"
import { useLanguage } from "@/context/language"
import { useCommand } from "@/context/command"

export const TERMINAL_TAB_PREFIX = "terminal://"

export function isTerminalTab(tab: string) {
  return tab.startsWith(TERMINAL_TAB_PREFIX)
}

export function ptyIdFromTab(tab: string) {
  if (!isTerminalTab(tab)) return
  return tab.slice(TERMINAL_TAB_PREFIX.length)
}

export function terminalTab(ptyId: string) {
  return `${TERMINAL_TAB_PREFIX}${ptyId}`
}

export function FileVisual(props: { path: string; active?: boolean }): JSX.Element {
  return (
    <div class="flex items-center gap-x-1.5 min-w-0">
      <Show
        when={!props.active}
        fallback={<FileIcon node={{ path: props.path, type: "file" }} class="size-4 shrink-0" />}
      >
        <span class="relative inline-flex size-4 shrink-0">
          <FileIcon node={{ path: props.path, type: "file" }} class="absolute inset-0 size-4 tab-fileicon-color" />
          <FileIcon node={{ path: props.path, type: "file" }} mono class="absolute inset-0 size-4 tab-fileicon-mono" />
        </span>
      </Show>
      <span class="text-14-medium truncate">{getFilename(props.path)}</span>
    </div>
  )
}

function TerminalVisual(props: { ptyId: string }): JSX.Element {
  const terminal = useTerminal()
  const language = useLanguage()
  const pty = createMemo(() => terminal.all().find((t) => t.id === props.ptyId))
  const isDefaultTitle = () => {
    const t = pty()
    if (!t) return true
    if (!Number.isFinite(t.titleNumber) || t.titleNumber <= 0) return false
    return isDefaultTerminalTitle(t.title, t.titleNumber)
  }
  const label = () => {
    language.locale()
    const t = pty()
    if (!t) return language.t("terminal.title")
    if (t.title && !isDefaultTitle()) return t.title
    if (Number.isFinite(t.titleNumber) && t.titleNumber > 0) return language.t("terminal.title.numbered", { number: t.titleNumber })
    if (t.title) return t.title
    return language.t("terminal.title")
  }
  return (
    <div class="flex items-center gap-x-1.5 min-w-0">
      <Icon name="terminal" class="size-4 shrink-0" />
      <span class="text-14-medium truncate">{label()}</span>
    </div>
  )
}

export function SortableTab(props: { tab: string; onTabClose: (tab: string) => void }): JSX.Element {
  const file = useFile()
  const language = useLanguage()
  const command = useCommand()
  const sortable = createSortable(props.tab)
  const path = createMemo(() => file.pathFromTab(props.tab))
  const content = createMemo(() => {
    if (isTerminalTab(props.tab)) {
      const ptyId = ptyIdFromTab(props.tab)
      if (!ptyId) return
      return <TerminalVisual ptyId={ptyId} />
    }
    const value = path()
    if (!value) return
    return <FileVisual path={value} />
  })
  return (
    <div use:sortable class="h-full flex items-center" classList={{ "opacity-0": sortable.isActiveDraggable }}>
      <div class="relative">
        <Tabs.Trigger
          value={props.tab}
          closeButton={
            <TooltipKeybind
              title={language.t("common.closeTab")}
              keybind={command.keybind("tab.close")}
              placement="bottom"
              gutter={10}
            >
              <IconButton
                icon="close-small"
                variant="ghost"
                class="h-5 w-5"
                onClick={() => props.onTabClose(props.tab)}
                aria-label={language.t("common.closeTab")}
              />
            </TooltipKeybind>
          }
          hideCloseButton
          onMiddleClick={() => props.onTabClose(props.tab)}
        >
          <Show when={content()}>{(value) => value()}</Show>
        </Tabs.Trigger>
      </div>
    </div>
  )
}
