export const DEFAULT_TITLE = "Markdown Preview";

export function pageTitle(template: string, name: string): string {
  return template.replace("${name}", () => name);
}
