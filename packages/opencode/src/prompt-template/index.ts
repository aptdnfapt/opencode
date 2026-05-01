import { ulid } from "ulid"
import { Database, eq, and, or } from "@/storage/db"
import {
  PromptTemplateTable,
  type PromptTemplate,
  type PromptTemplateRow,
  toRow,
  fromRow,
} from "./prompt-template.sql"

function list(projectPath?: string): PromptTemplate[] {
  return Database.use((db) =>
    db
      .select()
      .from(PromptTemplateTable)
      .where(
        projectPath
          ? or(eq(PromptTemplateTable.scope, "global"), eq(PromptTemplateTable.project_path, projectPath))
          : eq(PromptTemplateTable.scope, "global"),
      )
      .all()
      .map(fromRow),
  )
}

function get(id: string): PromptTemplate | undefined {
  const row = Database.use((db) =>
    db.select().from(PromptTemplateTable).where(eq(PromptTemplateTable.id, id)).get(),
  )
  return row ? fromRow(row) : undefined
}

function getByName(name: string, projectPath?: string): PromptTemplate | undefined {
  const rows = Database.use((db) =>
    db
      .select()
      .from(PromptTemplateTable)
      .where(
        and(
          eq(PromptTemplateTable.name, name),
          projectPath
            ? or(eq(PromptTemplateTable.scope, "global"), eq(PromptTemplateTable.project_path, projectPath))
            : eq(PromptTemplateTable.scope, "global"),
        ),
      )
      .all(),
  )
  const project = rows.find((r) => r.scope === "project")
  if (project) return fromRow(project)
  const global = rows.find((r) => r.scope === "global")
  if (global) return fromRow(global)
  return undefined
}

function create(input: { name: string; content: string; scope: "global" | "project"; projectPath?: string }): PromptTemplate {
  const now = Date.now()
  const template: PromptTemplate = {
    id: ulid(),
    name: input.name,
    content: input.content,
    scope: input.scope,
    projectPath: input.projectPath,
    timeCreated: now,
    timeUpdated: now,
  }
  Database.use((db) => db.insert(PromptTemplateTable).values(toRow(template)).run())
  return template
}

function update(id: string, input: { name?: string; content?: string; scope?: "global" | "project"; projectPath?: string }): PromptTemplate {
  const now = Date.now()
  const set: Partial<PromptTemplateRow> = { time_updated: now }
  if (input.name !== undefined) set.name = input.name
  if (input.content !== undefined) set.content = input.content
  if (input.scope !== undefined) {
    set.scope = input.scope
    set.project_path = input.scope === "project" ? (input.projectPath ?? null) : null
  }

  Database.use((db) =>
    db.update(PromptTemplateTable).set(set).where(eq(PromptTemplateTable.id, id)).run(),
  )
  const result = get(id)
  if (!result) throw new Error(`Prompt template not found: ${id}`)
  return result
}

function remove(id: string): void {
  Database.use((db) => db.delete(PromptTemplateTable).where(eq(PromptTemplateTable.id, id)).run())
}

export const PromptTemplateSvc = {
  list,
  get,
  getByName,
  create,
  update,
  remove,
}

export * as PromptTemplateModule from "."
