import { createSimpleContext } from "@opencode-ai/ui/context"
import { createMemo, createSignal, onMount } from "solid-js"
import { useSDK } from "./sdk"
import type { PromptTemplateListResponse } from "@opencode-ai/sdk/v2/client"

type PromptTemplate = PromptTemplateListResponse[number]

export const { use: usePromptTemplates, provider: PromptTemplatesProvider } = createSimpleContext({
  name: "PromptTemplates",
  init: () => {
    const sdk = useSDK()
    const [templates, setTemplates] = createSignal<PromptTemplate[]>([])
    const [loading, setLoading] = createSignal(true)

    const load = async () => {
      setLoading(true)
      try {
        const result = await sdk.client.promptTemplate.list()
        setTemplates(result.data ?? [])
      } catch {
        setTemplates([])
      } finally {
        setLoading(false)
      }
    }

    onMount(load)

    const create = async (input: { name: string; content: string; scope: "global" | "project" }) => {
      const result = await sdk.client.promptTemplate.create(input)
      const t = result.data!
      setTemplates((prev) => [...prev, t])
      return t
    }

    const update = async (id: string, input: { name?: string; content?: string; scope?: "global" | "project" }) => {
      const result = await sdk.client.promptTemplate.update({ id, ...input })
      const t = result.data!
      setTemplates((prev) => prev.map((p) => (p.id === id ? t : p)))
      return t
    }

    const remove = async (id: string) => {
      await sdk.client.promptTemplate.delete({ id })
      setTemplates((prev) => prev.filter((p) => p.id !== id))
    }

    const getByName = createMemo(() => (name: string) => {
      const list = templates()
      const project = list.find((t) => t.scope === "project" && t.name === name)
      if (project) return project
      return list.find((t) => t.scope === "global" && t.name === name)
    })

    const getById = createMemo(() => (id: string) => templates().find((t) => t.id === id))

    return {
      templates,
      loading,
      load,
      create,
      update,
      remove,
      getByName,
      getById,
    }
  },
})
