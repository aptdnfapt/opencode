CREATE TABLE `prompt_template` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `content` text NOT NULL,
  `scope` text NOT NULL,
  `project_path` text,
  `time_created` integer NOT NULL,
  `time_updated` integer NOT NULL
);
CREATE INDEX `prompt_template_name_idx` ON `prompt_template` (`name`);
