import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

import type { JsonObject, JsonSchemaShape, JsonValue } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTimestamp(value: string) {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function sentenceCase(value: string) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function titleFromIdentifier(value: string) {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function truncate(value: string, length = 180) {
  if (value.length <= length) return value;
  return `${value.slice(0, length - 1)}…`;
}

export function safeJson(value: unknown): JsonValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => safeJson(item));
  }

  if (typeof value === "object" && value) {
    const entries = Object.entries(value as Record<string, unknown>).map(
      ([key, nested]) => [key, safeJson(nested)] as const,
    );

    return Object.fromEntries(entries);
  }

  return String(value);
}

export function tokenize(value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .filter((token) => token.length > 1);
}

export function summarizeSchema(schema: JsonSchemaShape | undefined) {
  if (!schema?.properties) {
    return ["No input schema was advertised for this item."];
  }

  const required = new Set(schema.required ?? []);

  return Object.entries(schema.properties).map(([key, property]) => {
    const type =
      property.type ??
      (property.enum ? "enum" : Array.isArray(property.items) ? "array" : "value");
    const rule = required.has(key) ? "required" : "optional";
    const description = property.description ? `: ${property.description}` : "";
    return `${key} (${type}, ${rule})${description}`;
  });
}

export function schemaPlaceholder(schema: JsonSchemaShape | undefined): JsonObject {
  if (!schema?.properties) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(schema.properties).map(([key, property]) => [
      key,
      placeholderValueForProperty(key, property),
    ]),
  );
}

function placeholderValueForProperty(name: string, property: JsonSchemaShape): JsonValue {
  if (property.default !== undefined) {
    return property.default;
  }

  if (property.enum?.length) {
    return property.enum[0] ?? "";
  }

  switch (property.type) {
    case "number":
    case "integer":
      return 1;
    case "boolean":
      return true;
    case "array":
      return [property.items ? placeholderValueForProperty(name, property.items) : "value"];
    case "object":
      return property.properties ? schemaPlaceholder(property) : {};
    default:
      if (name.includes("url")) return "https://example.com";
      if (name.includes("email")) return "user@example.com";
      if (name.includes("path")) return "/workspace/project";
      if (name.includes("query")) return "Find the latest roadmap note";
      if (name.includes("uri")) return "docs://getting-started";
      return `example_${name}`;
  }
}

export function parseStatusCode(message: string) {
  const match = message.match(/\b(4\d{2}|5\d{2})\b/);
  return match ? Number(match[1]) : undefined;
}
