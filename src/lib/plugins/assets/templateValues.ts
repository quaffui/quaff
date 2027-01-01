import { parse } from "svelte/compiler";
import type { Expression, TemplateLiteral } from "estree";

type FiniteValue = string | number;

interface TemplateOptions {
  quasis?: TemplateLiteral["quasis"];
  splitWords: boolean;
  limit?: number;
}

const TEMPLATE_DELIMITER_PATTERN = /\\[\s\S]|`/g;
const MAX_TEMPLATE_DELIMITERS = 64;
const MAX_TEMPLATE_VARIANTS = 256;
const UNKNOWN_INTERPOLATION = "\0";

/** Only unfinished words need to be combined with the next interpolation. */
export function expandTemplate(
  expressions: string[][],
  { quasis, splitWords, limit = MAX_TEMPLATE_VARIANTS }: TemplateOptions
) {
  // Svelte attributes already include text parts. JS templates keep them separately.
  const parts =
    quasis?.flatMap(({ value }, index) => {
      const text = [value.cooked ?? value.raw];
      return index < expressions.length ? [text, expressions[index]] : [text];
    }) ?? expressions;
  const words = new Set<string>();
  let variants = [""];
  let complete = true;

  for (const choices of parts) {
    if (!choices.length || variants.length * choices.length > limit) {
      if (!splitWords) {
        return { values: [], complete: false };
      }

      // Discard the whole unknown word, including its prefix and any later suffix.
      variants = [UNKNOWN_INTERPOLATION];
      complete = false;
      continue;
    }

    const combined = variants.flatMap((prefix) => choices.map((value) => prefix + value));
    variants = [...new Set(splitWords ? combined.map(collectWords) : combined)];
  }

  if (!splitWords) {
    return { values: variants, complete };
  }

  variants.forEach((value) => words.add(value));
  const values = [...words].filter((word) => word && !word.includes(UNKNOWN_INTERPOLATION));
  return { values, complete };

  function collectWords(value: string) {
    const tokens = value.split(/\s+/);
    const suffix = tokens.pop()!;
    tokens.forEach((word) => words.add(word));
    return suffix;
  }
}

export function collectTemplateCandidates(code: string): Set<string> {
  const candidates = new Set<string>();
  const delimiters = collectTemplateDelimiters(code);

  for (let start = 0; start < delimiters.length; start++) {
    const template = findTemplateExpression(code, delimiters, start);

    if (!template) {
      continue;
    }

    const result = evaluateTemplate(template.expression, true);
    result.values.forEach((value) => candidates.add(value));
    start = template.end;
  }

  return candidates;
}

function collectTemplateDelimiters(code: string) {
  const delimiters: number[] = [];

  for (const match of code.matchAll(TEMPLATE_DELIMITER_PATTERN)) {
    if (match[0] === "`") {
      delimiters.push(match.index);
    }
  }

  return delimiters;
}

function findTemplateExpression(code: string, delimiters: number[], start: number) {
  const limit = Math.min(delimiters.length, start + MAX_TEMPLATE_DELIMITERS);

  for (let end = start + 1; end < limit; end++) {
    const template = code.slice(delimiters[start], delimiters[end] + 1);
    const expression = parseTemplate(template);

    if (expression) {
      return { end, expression };
    }
  }
}

function parseTemplate(template: string) {
  try {
    const root = parse(`<script>const value = ${template};</script>`, { modern: true });
    const declaration = root.instance?.content.body[0];

    if (
      root.instance?.content.body.length !== 1 ||
      declaration?.type !== "VariableDeclaration" ||
      declaration.declarations.length !== 1
    ) {
      return;
    }

    const expression = declaration.declarations[0].init;

    return expression?.type === "TemplateLiteral" ? expression : undefined;
  } catch {
    // Source files can contain unfinished templates while the development server runs.
    return;
  }
}

function evaluateTemplate(template: TemplateLiteral, splitWords: boolean) {
  const values = template.expressions.map((part) => getFiniteValues(part).map(String));
  return expandTemplate(values, { quasis: template.quasis, splitWords });
}

function getFiniteValues(expression: Expression): FiniteValue[] {
  switch (expression.type) {
    case "Literal":
      return typeof expression.value === "string" || typeof expression.value === "number"
        ? [expression.value]
        : [];
    case "ConditionalExpression": {
      const consequent = getFiniteValues(expression.consequent);
      const alternate = getFiniteValues(expression.alternate);

      if (!consequent.length || !alternate.length) {
        return [];
      }

      const variants = [...new Set([...consequent, ...alternate])];

      return variants.length <= MAX_TEMPLATE_VARIANTS ? variants : [];
    }
    case "BinaryExpression": {
      if (expression.operator !== "+" || expression.left.type === "PrivateIdentifier") {
        return [];
      }

      const left = getFiniteValues(expression.left);
      const right = getFiniteValues(expression.right);

      if (left.length * right.length > MAX_TEMPLATE_VARIANTS) {
        return [];
      }

      const sums = left.flatMap((prefix) => right.map((suffix) => addFiniteValues(prefix, suffix)));
      return [...new Set(sums)];
    }
    case "TemplateLiteral":
      return evaluateTemplate(expression, false).values;
    default:
      return [];
  }
}

function addFiniteValues(left: FiniteValue, right: FiniteValue) {
  if (typeof left === "number" && typeof right === "number") {
    return left + right;
  }

  return String(left) + right;
}
