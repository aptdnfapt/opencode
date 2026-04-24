import { sqliteTable, text, index } from "drizzle-orm/sqlite-core"
import { Timestamps } from "../storage/schema.sql"

export const PromptTemplateTable = sqliteTable(
  "prompt_template",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    content: text().notNull(),
    scope: text().$type<"global" | "project">().notNull(),
    project_path: text(),
    ...Timestamps,
  },
  (table) => [index("prompt_template_name_idx").on(table.name)],
)

export type PromptTemplateRow = typeof PromptTemplateTable.$inferSelect
export type PromptTemplateInsert = typeof PromptTemplateTable.$inferInsert

export interface PromptTemplate {
  id: string
  name: string
  content: string
  scope: "global" | "project"
  projectPath?: string
  timeCreated: number
  timeUpdated: number
}

export function toRow(t: PromptTemplate): PromptTemplateRow {
  return {
    id: t.id,
    name: t.name,
    content: t.content,
    scope: t.scope,
    project_path: t.projectPath ?? null,
    time_created: t.timeCreated,
    time_updated: t.timeUpdated,
  }
}

export function fromRow(r: PromptTemplateRow): PromptTemplate {
  return {
    id: r.id,
    name: r.name,
    content: r.content,
    scope: r.scope,
    projectPath: r.project_path ?? undefined,
    timeCreated: r.time_created,
    timeUpdated: r.time_updated,
  }
}
