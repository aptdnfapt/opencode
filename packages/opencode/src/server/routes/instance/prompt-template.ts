import { Hono } from "hono"
import { describeRoute, validator, resolver } from "hono-openapi"
import z from "zod"
import { PromptTemplateSvc } from "@/prompt-template"
import { Instance } from "@/project/instance"
import { lazy } from "@/util/lazy"

const TemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  content: z.string(),
  scope: z.enum(["global", "project"]),
  projectPath: z.string().optional(),
  timeCreated: z.number(),
  timeUpdated: z.number(),
})

export const PromptTemplateRoutes = lazy(() =>
  new Hono()
    .get(
      "/",
      describeRoute({
        summary: "List prompt templates",
        description: "Get all prompt templates (global + project-specific).",
        operationId: "prompt-template.list",
        responses: {
          200: {
            description: "List of prompt templates",
            content: {
              "application/json": {
                schema: resolver(TemplateSchema.array()),
              },
            },
          },
        },
      }),
      async (c) => {
        const templates = PromptTemplateSvc.list(Instance.worktree)
        return c.json(templates)
      },
    )
    .get(
      "/:id",
      describeRoute({
        summary: "Get prompt template",
        description: "Get a single prompt template by ID.",
        operationId: "prompt-template.get",
        responses: {
          200: {
            description: "Prompt template",
            content: {
              "application/json": {
                schema: resolver(TemplateSchema),
              },
            },
          },
        },
      }),
      validator("param", z.object({ id: z.string() })),
      async (c) => {
        const { id } = c.req.valid("param")
        const template = PromptTemplateSvc.get(id)
        if (!template) return c.json({ error: "Not found" }, 404)
        return c.json(template)
      },
    )
    .post(
      "/",
      describeRoute({
        summary: "Create prompt template",
        description: "Create a new prompt template.",
        operationId: "prompt-template.create",
        responses: {
          200: {
            description: "Created prompt template",
            content: {
              "application/json": {
                schema: resolver(TemplateSchema),
              },
            },
          },
        },
      }),
      validator(
        "json",
        z.object({
          name: z.string().min(1),
          content: z.string(),
          scope: z.enum(["global", "project"]),
        }),
      ),
      async (c) => {
        const body = c.req.valid("json")
        const template = PromptTemplateSvc.create({
          name: body.name,
          content: body.content,
          scope: body.scope,
          projectPath: body.scope === "project" ? Instance.worktree : undefined,
        })
        return c.json(template)
      },
    )
    .patch(
      "/:id",
      describeRoute({
        summary: "Update prompt template",
        description: "Update a prompt template's name or content.",
        operationId: "prompt-template.update",
        responses: {
          200: {
            description: "Updated prompt template",
            content: {
              "application/json": {
                schema: resolver(TemplateSchema),
              },
            },
          },
        },
      }),
      validator("param", z.object({ id: z.string() })),
      validator(
        "json",
        z.object({
          name: z.string().min(1).optional(),
          content: z.string().optional(),
          scope: z.enum(["global", "project"]).optional(),
        }),
      ),
      async (c) => {
        const { id } = c.req.valid("param")
        const body = c.req.valid("json")
        const template = PromptTemplateSvc.update(id, {
          ...body,
          ...(body.scope === "project" ? { projectPath: Instance.worktree } : {}),
        })
        return c.json(template)
      },
    )
    .delete(
      "/:id",
      describeRoute({
        summary: "Delete prompt template",
        description: "Delete a prompt template.",
        operationId: "prompt-template.delete",
        responses: {
          200: {
            description: "Deleted",
            content: {
              "application/json": {
                schema: resolver(z.boolean()),
              },
            },
          },
        },
      }),
      validator("param", z.object({ id: z.string() })),
      async (c) => {
        const { id } = c.req.valid("param")
        PromptTemplateSvc.remove(id)
        return c.json(true)
      },
    ),
)
