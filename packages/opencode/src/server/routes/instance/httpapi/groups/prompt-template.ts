import { Schema } from "effect"
import { HttpApi, HttpApiEndpoint, HttpApiError, HttpApiGroup, OpenApi } from "effect/unstable/httpapi"
import { Authorization } from "../middleware/authorization"
import { InstanceContextMiddleware } from "../middleware/instance-context"
import { WorkspaceRoutingMiddleware } from "../middleware/workspace-routing"
import { described } from "./metadata"

const root = "/prompt-template"

const Scope = Schema.Union([Schema.Literal("global"), Schema.Literal("project")])

const PromptTemplate = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  content: Schema.String,
  scope: Scope,
  projectPath: Schema.optional(Schema.String),
  timeCreated: Schema.Number,
  timeUpdated: Schema.Number,
})

const CreatePayload = Schema.Struct({
  name: Schema.String,
  content: Schema.String,
  scope: Scope,
})

const UpdatePayload = Schema.Struct({
  name: Schema.optional(Schema.String),
  content: Schema.optional(Schema.String),
  scope: Schema.optional(Scope),
})

export const PromptTemplateApi = HttpApi.make("prompt-template")
  .add(
    HttpApiGroup.make("prompt-template")
      .add(
        HttpApiEndpoint.get("list", root, {
          success: described(Schema.Array(PromptTemplate), "List of prompt templates"),
        }).annotateMerge(
          OpenApi.annotations({
            identifier: "prompt-template.list",
            summary: "List prompt templates",
            description: "Get all prompt templates (global + project-specific).",
          }),
        ),
        HttpApiEndpoint.get("get", `${root}/:id`, {
          params: { id: Schema.String },
          success: described(PromptTemplate, "Prompt template"),
          error: [HttpApiError.NotFound],
        }).annotateMerge(
          OpenApi.annotations({
            identifier: "prompt-template.get",
            summary: "Get prompt template",
            description: "Get a single prompt template by ID.",
          }),
        ),
        HttpApiEndpoint.post("create", root, {
          payload: CreatePayload,
          success: described(PromptTemplate, "Created prompt template"),
          error: [HttpApiError.BadRequest],
        }).annotateMerge(
          OpenApi.annotations({
            identifier: "prompt-template.create",
            summary: "Create prompt template",
            description: "Create a new prompt template.",
          }),
        ),
        HttpApiEndpoint.patch("update", `${root}/:id`, {
          params: { id: Schema.String },
          payload: UpdatePayload,
          success: described(PromptTemplate, "Updated prompt template"),
          error: [HttpApiError.NotFound, HttpApiError.BadRequest],
        }).annotateMerge(
          OpenApi.annotations({
            identifier: "prompt-template.update",
            summary: "Update prompt template",
            description: "Update a prompt template's name, content, or scope.",
          }),
        ),
        HttpApiEndpoint.delete("delete", `${root}/:id`, {
          params: { id: Schema.String },
          success: described(Schema.Boolean, "Deleted successfully"),
          error: [HttpApiError.NotFound],
        }).annotateMerge(
          OpenApi.annotations({
            identifier: "prompt-template.delete",
            summary: "Delete prompt template",
            description: "Delete a prompt template.",
          }),
        ),
      )
      .annotateMerge(
        OpenApi.annotations({
          title: "prompt-template",
          description: "Prompt template CRUD routes.",
        }),
      )
      .middleware(InstanceContextMiddleware)
      .middleware(WorkspaceRoutingMiddleware)
      .middleware(Authorization),
  )
  .annotateMerge(
    OpenApi.annotations({
      title: "opencode HttpApi",
      version: "0.0.1",
      description: "Effect HttpApi surface for prompt template routes.",
    }),
  )
