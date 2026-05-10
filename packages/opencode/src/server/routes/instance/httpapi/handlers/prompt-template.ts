import { PromptTemplateSvc } from "@/prompt-template"
import { Instance } from "@/project/instance"
import { Effect } from "effect"
import { HttpApiBuilder, HttpApiError } from "effect/unstable/httpapi"
import { InstanceHttpApi } from "../api"

export const promptTemplateHandlers = HttpApiBuilder.group(InstanceHttpApi, "prompt-template", (handlers) =>
  Effect.gen(function* () {
    const list = Effect.fn("PromptTemplateHttpApi.list")(function* () {
      return yield* Effect.sync(() => PromptTemplateSvc.list(Instance.worktree))
    })

    const get = Effect.fn("PromptTemplateHttpApi.get")(function* (ctx: {
      params: { id: string }
    }) {
      const template = yield* Effect.sync(() => PromptTemplateSvc.get(ctx.params.id))
      if (!template) return yield* Effect.fail(new HttpApiError.NotFound({}))
      return template
    })

    const create = Effect.fn("PromptTemplateHttpApi.create")(function* (ctx: {
      payload: { name: string; content: string; scope: "global" | "project" }
    }) {
      return yield* Effect.sync(() =>
        PromptTemplateSvc.create({
          name: ctx.payload.name,
          content: ctx.payload.content,
          scope: ctx.payload.scope,
          projectPath: ctx.payload.scope === "project" ? Instance.worktree : undefined,
        }),
      )
    })

    const update = Effect.fn("PromptTemplateHttpApi.update")(function* (ctx: {
      params: { id: string }
      payload: { name?: string; content?: string; scope?: "global" | "project" }
    }) {
      return yield* Effect.sync(() =>
        PromptTemplateSvc.update(ctx.params.id, {
          ...ctx.payload,
          ...(ctx.payload.scope === "project" ? { projectPath: Instance.worktree } : {}),
        }),
      )
    })

    const del = Effect.fn("PromptTemplateHttpApi.delete")(function* (ctx: { params: { id: string } }) {
      yield* Effect.sync(() => PromptTemplateSvc.remove(ctx.params.id))
      return true
    })

    return handlers.handle("list", list).handle("get", get).handle("create", create).handle("update", update).handle("delete", del)
  }),
)
