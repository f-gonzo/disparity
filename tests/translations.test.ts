import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { locales } from "../src/lib/locales.ts";
import { translator } from "../src/lib/translate.ts";

const sourceRoot = new URL("../src/", import.meta.url);
const dictionaries: Record<string, Record<string, unknown>> = JSON.parse(
  readFileSync(new URL("lib/messages/translations.json", sourceRoot), "utf8"),
);
const bundledLocales = locales.filter(locale => locale !== "en" && locale !== "it").sort();
const reference = dictionaries.fr;
const placeholders = (message: string) => [...new Set(message.match(/\{\w+\}/g) ?? [])].sort();
const preview = (message: string) => JSON.stringify(message.length > 100 ? message.slice(0, 99) + "…" : message);

function assertNoProblems(problems: string[]) {
  if (problems.length === 0) return;
  const samples = problems.slice(0, 12).join("\n");
  assert.fail(`${problems.length} translation errors\n${samples}`);
}

test("bundled dictionaries match the supported locales and preserve placeholders", () => {
  assert.deepEqual(Object.keys(dictionaries).sort(), bundledLocales);
  assert.ok(reference && typeof reference === "object" && !Array.isArray(reference), "fr");
  const problems: string[] = [];
  for (const [locale, dictionary] of Object.entries(dictionaries)) {
    assert.ok(dictionary && typeof dictionary === "object" && !Array.isArray(dictionary), locale);
    for (const [source, translation] of Object.entries(dictionary)) {
      const label = `${locale} ${preview(source)}`;
      if (!Object.hasOwn(reference, source)) problems.push(`${label} has no shared key`);
      if (typeof translation !== "string" || !translation.trim()) {
        problems.push(`${label} needs a nonempty translation`);
      } else if (placeholders(translation).join() !== placeholders(source).join()) {
        problems.push(`${label} has mismatched placeholders`);
      }
    }
    for (const source of Object.keys(reference)) {
      if (!Object.hasOwn(dictionary, source)) problems.push(`${locale} is missing ${preview(source)}`);
    }
  }
  assertNoProblems(problems);
});

function propertyName(node: ts.PropertyName): string | undefined {
  return ts.isIdentifier(node) || ts.isStringLiteralLike(node) || ts.isNumericLiteral(node) ? node.text : undefined;
}

function unwrapCopy(node: ts.Expression): ts.Expression {
  while (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) {
    node = node.expression;
  }
  return node;
}

function copyLeaves(node: ts.Expression, path: string, leaves: Map<string, string>, file: ts.SourceFile): void {
  node = unwrapCopy(node);
  if (ts.isStringLiteralLike(node)) {
    leaves.set(path, node.text);
  } else if (ts.isArrayLiteralExpression(node)) {
    node.elements.forEach((element, index) => copyLeaves(element, `${path}[${index}]`, leaves, file));
  } else if (ts.isObjectLiteralExpression(node)) {
    for (const property of node.properties) {
      const name = ts.isPropertyAssignment(property) && propertyName(property.name);
      assert.ok(typeof name === "string" && ts.isPropertyAssignment(property), `Unsupported copy property in ${file.fileName}`);
      copyLeaves(property.initializer, `${path}.${name}`, leaves, file);
    }
  } else {
    assert.fail(`Unsupported copy expression ${node.getText(file)} in ${file.fileName}`);
  }
}

function copyArgument(node: ts.Expression, file: ts.SourceFile): Map<string, string> {
  node = unwrapCopy(node);
  if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression)) {
    const name = node.expression.text;
    const member = node.name.text;
    for (const statement of file.statements) {
      if (!ts.isVariableStatement(statement)) continue;
      const declaration = statement.declarationList.declarations.find(candidate =>
        ts.isIdentifier(candidate.name) && candidate.name.text === name,
      );
      if (!declaration?.initializer) continue;
      const initializer = unwrapCopy(declaration.initializer);
      if (!ts.isObjectLiteralExpression(initializer)) continue;
      const property = initializer.properties.find(candidate =>
        ts.isPropertyAssignment(candidate) && propertyName(candidate.name) === member,
      );
      if (property && ts.isPropertyAssignment(property)) {
        node = property.initializer;
        break;
      }
    }
  }
  const leaves = new Map<string, string>();
  copyLeaves(node, "", leaves, file);
  return leaves;
}

test("source copy has bundled coverage and every inline variant can interpolate", () => {
  const problems: string[] = [];
  const checkMessage = (source: string, italian: string | undefined, values: string[], location: string) => {
    const label = `${location} ${preview(source)}`;
    if (!Object.hasOwn(reference, source)) problems.push(`${label} has no bundled translation`);
    if (!italian?.trim()) problems.push(`${label} needs Italian copy`);
    const required = [...new Set([...placeholders(source), ...placeholders(italian ?? "")])];
    const missing = required.filter(token => !values.includes(token));
    if (missing.length) problems.push(`${label} needs values for ${missing.join(", ")}`);
  };

  for (const filename of readdirSync(sourceRoot, { recursive: true, encoding: "utf8" }).filter(name => /\.tsx?$/.test(name)).sort()) {
    const file = ts.createSourceFile(filename, readFileSync(new URL(filename, sourceRoot), "utf8"), ts.ScriptTarget.Latest);
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        const where = `${filename}:${file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1}`;
        if (node.expression.text === "t") {
          const [source, italian, values] = node.arguments;
          if (source && ts.isStringLiteralLike(source)) {
            const valueNames = values && ts.isObjectLiteralExpression(values)
              ? values.properties.flatMap(property => {
                const name = property.name && propertyName(property.name);
                return name === undefined ? [] : [`{${name}}`];
              })
              : [];
            checkMessage(source.text, italian && ts.isStringLiteralLike(italian) ? italian.text : undefined, valueNames, where);
          }
        } else if (node.expression.text === "translateCopy" && filename !== "lib/translate.ts") {
          const [, source, italian] = node.arguments;
          const englishCopy = copyArgument(source, file);
          const italianCopy = italian ? copyArgument(italian, file) : new Map<string, string>();
          for (const [key, message] of englishCopy) checkMessage(message, italianCopy.get(key), [], where + key);
          for (const key of italianCopy.keys()) {
            if (!englishCopy.has(key)) problems.push(`${where}${key} has no corresponding English copy`);
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  assertNoProblems(problems);
});

test("runtime interpolation handles reordered placeholders and zero values", () => {
  const source = "{first} adults in {second}";
  const translate = translator({ [source]: "{second} · {first} adultes" });
  assert.equal(translate(source, undefined, { first: 0, second: "France" }), "France · 0 adultes");
  assert.equal(translator({}, true)(source, "{second} · {first} adulti", { first: 0, second: "Italia" }), "Italia · 0 adulti");
});
