import { parse, preprocess, type AST } from "svelte/compiler";
import { COMPONENT_DEFINITIONS } from "../../internal/componentRegistry.js";
import { canCollectNamespaceComponents } from "./namespaceUsage.js";
import { parseSourceSyntax } from "./sourceSyntax.js";
import { collectTemplateCandidates } from "./templateValues.js";
import { createFiniteIconEvaluator } from "./fonts/finiteIconValues.js";
import type { IconSourceUsage } from "./fonts/iconSourceUsage.js";

export interface SourceUsage {
  candidates: Set<string>;
  componentPaths: Set<string>;
  hasFullCssImport: boolean;
  instanceScriptContentStart?: number;
  hasVirtualCssImport: boolean;
  iconUsage?: IconSourceUsage;
}

const CANDIDATE_PATTERN = /[A-Za-z0-9_-]+/g;
const ASSET_ATTRIBUTE = String.raw`(?:class|name|icon|\w+Icon)`;
const ASSET_ATTRIBUTE_PATTERN = new RegExp(`^${ASSET_ATTRIBUTE}$`);
// Avoid parsing the whole file for plain text and unrelated interpolations.
const INTERPOLATED_ATTRIBUTE_PATTERN = new RegExp(
  String.raw`\s${ASSET_ATTRIBUTE}\s*=\s*(?:"[^"{}]*|'[^'{}]*)\{`
);
const DIRECT_COMPONENT_PATTERN = /@quaffui\/quaff\/components\/([^"'`\s?#]+)/g;
const TOKEN_GAP_PATTERN = String.raw`(?:\s|/\*[\s\S]*?\*/|//[^\r\n]*)*`;
// Only parse namespaces that could import Quaff; escaped sources need the parser to decode them.
const NAMESPACE_IMPORT_PATTERN = new RegExp(
  String.raw`\*${TOKEN_GAP_PATTERN}as${TOKEN_GAP_PATTERN}[^\s/"';*]+${TOKEN_GAP_PATTERN}` +
    String.raw`from${TOKEN_GAP_PATTERN}(?:["']@quaffui/quaff["']|["'][^"'\\\r\n]*\\)`
);

const DYNAMIC_IMPORT_PATTERN = new RegExp(
  String.raw`\bimport${TOKEN_GAP_PATTERN}\(${TOKEN_GAP_PATTERN}` + "[\"'`]@quaffui/quaff[\"'`]"
);
const WILDCARD_EXPORT_PATTERN = new RegExp(
  String.raw`\bexport${TOKEN_GAP_PATTERN}\*(?:${TOKEN_GAP_PATTERN}as${TOKEN_GAP_PATTERN}[\w$]+)?` +
    String.raw`${TOKEN_GAP_PATTERN}from${TOKEN_GAP_PATTERN}["']@quaffui/quaff["']`
);

export async function analyzeSource(
  code: string,
  isRootLayout = false,
  includeTemplates = false,
  iconOptions?: { file: string; isLibrary?: boolean }
): Promise<SourceUsage> {
  const layout = isRootLayout ? await parseLayout(code) : undefined;
  const hasInterpolations = includeTemplates && INTERPOLATED_ATTRIBUTE_PATTERN.test(code);
  let syntax = layout;

  if (hasInterpolations && !syntax) {
    syntax = await parseSourceSyntax(code);
  }

  const evaluator = hasInterpolations && syntax ? createFiniteIconEvaluator(syntax) : undefined;
  const candidates = collectSourceCandidates(code, includeTemplates, evaluator);
  const componentPaths = new Set<string>();

  for (const match of code.matchAll(DIRECT_COMPONENT_PATTERN)) {
    componentPaths.add(match[1]);
  }

  if (NAMESPACE_IMPORT_PATTERN.test(code)) {
    const canCollect = await canCollectNamespaceComponents(code, candidates, syntax);

    if (!canCollect) {
      addAllComponents(candidates);
    }
  }

  // Whole-package imports and re-exports can hide the selected components from this scan.
  if (DYNAMIC_IMPORT_PATTERN.test(code) || WILDCARD_EXPORT_PATTERN.test(code)) {
    addAllComponents(candidates);
  }

  const instanceScript = layout?.instance?.content as
    (AST.Script["content"] & { start: number }) | undefined;
  const imports = collectLayoutImports(layout);
  let iconUsage: IconSourceUsage | undefined;

  if (iconOptions) {
    const { collectIconSourceUsage } = await import("./fonts/iconSourceUsage.js");
    iconUsage = await collectIconSourceUsage(code, iconOptions.file, {
      isLibrary: iconOptions.isLibrary,
      syntax,
      evaluator,
    });
  }

  return {
    candidates,
    componentPaths,
    hasFullCssImport: imports.has("@quaffui/quaff/css/index.css"),
    hasVirtualCssImport: imports.has("virtual:quaff.css") || imports.has("virtual:quaff/css"),
    instanceScriptContentStart: instanceScript?.start,
    ...(iconUsage && { iconUsage }),
  };
}

function collectSourceCandidates(
  code: string,
  includeTemplates: boolean,
  evaluator?: ReturnType<typeof createFiniteIconEvaluator>
) {
  const candidates = new Set(code.match(CANDIDATE_PATTERN) ?? []);

  if (includeTemplates) {
    for (const candidate of collectTemplateCandidates(code)) {
      candidates.add(candidate);
    }
  }

  if (!evaluator) {
    return candidates;
  }

  for (const node of evaluator.nodes) {
    if (
      node.type === "Attribute" &&
      Array.isArray(node.value) &&
      node.value.length > 1 &&
      ASSET_ATTRIBUTE_PATTERN.test(String(node.name))
    ) {
      evaluator.getValues(node).values.forEach((value) => candidates.add(value));
    }
  }

  return candidates;
}

function collectLayoutImports(layout: AST.Root | undefined) {
  const imports = new Set<string>();
  addScriptImports(imports, layout?.instance);
  addScriptImports(imports, layout?.module);

  return imports;
}

function addScriptImports(imports: Set<string>, script: AST.Script | null | undefined) {
  for (const node of script?.content.body ?? []) {
    const isTypeOnly = "importKind" in node && node.importKind === "type";

    if (node.type === "ImportDeclaration" && !isTypeOnly && typeof node.source.value === "string") {
      imports.add(node.source.value);
    }
  }
}

async function parseLayout(code: string) {
  // Leave styles to the application's preprocessors while preserving script offsets.
  const layout = await preprocess(code, {
    style: ({ content }) => ({ code: content.replace(/[^\r\n]/g, " ") }),
  });

  return parse(layout.code, { modern: true });
}

function addAllComponents(candidates: Set<string>) {
  for (const name of Object.keys(COMPONENT_DEFINITIONS)) {
    candidates.add(name);
  }
}
