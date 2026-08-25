/**
 * biome-plugin-sonarjs
 *
 * GritQL port of the classic eslint-plugin-sonarjs rule set for Biome 2.x.
 */

import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

/** @typedef {{ name: string, file: string, recommended: boolean, eslint: string, fixable?: boolean }} RuleMeta */

/** @type {RuleMeta[]} */
export const ruleMeta = [
	{
		name: "no-all-duplicated-branches",
		file: "no-all-duplicated-branches.grit",
		recommended: true,
		eslint: "sonarjs/no-all-duplicated-branches",
	},
	{
		name: "no-duplicated-branches",
		file: "no-duplicated-branches.grit",
		recommended: true,
		eslint: "sonarjs/no-duplicated-branches",
	},
	{
		name: "no-identical-conditions",
		file: "no-identical-conditions.grit",
		recommended: true,
		eslint: "sonarjs/no-identical-conditions",
	},
	{
		name: "no-identical-expressions",
		file: "no-identical-expressions.grit",
		recommended: true,
		eslint: "sonarjs/no-identical-expressions",
	},
	{
		name: "elseif-without-else",
		file: "elseif-without-else.grit",
		recommended: false,
		eslint: "sonarjs/elseif-without-else",
	},
	{
		name: "no-nested-switch",
		file: "no-nested-switch.grit",
		recommended: true,
		eslint: "sonarjs/no-nested-switch",
	},
	{
		name: "no-nested-template-literals",
		file: "no-nested-template-literals.grit",
		recommended: true,
		eslint: "sonarjs/no-nested-template-literals",
	},
	{
		name: "no-small-switch",
		file: "no-small-switch.grit",
		recommended: true,
		eslint: "sonarjs/no-small-switch",
	},
	{
		name: "no-inverted-boolean-check",
		file: "no-inverted-boolean-check.grit",
		recommended: false,
		eslint: "sonarjs/no-inverted-boolean-check",
		fixable: true,
	},
	{
		name: "no-redundant-boolean",
		file: "no-redundant-boolean.grit",
		recommended: true,
		eslint: "sonarjs/no-redundant-boolean",
		fixable: true,
	},
	{
		name: "prefer-immediate-return",
		file: "prefer-immediate-return.grit",
		recommended: true,
		eslint: "sonarjs/prefer-immediate-return",
	},
	{
		name: "prefer-single-boolean-return",
		file: "prefer-single-boolean-return.grit",
		recommended: true,
		eslint: "sonarjs/prefer-single-boolean-return",
		fixable: true,
	},
	{
		name: "prefer-object-literal",
		file: "prefer-object-literal.grit",
		recommended: true,
		eslint: "sonarjs/prefer-object-literal",
	},
	{
		name: "no-redundant-jump",
		file: "no-redundant-jump.grit",
		recommended: true,
		eslint: "sonarjs/no-redundant-jump",
	},
];

export const pluginManifest = join(root, "biome-manifest.jsonc");

export const presets = {
	recommended: join(root, "presets", "recommended.json"),
};

/** Absolute paths to every .grit rule, keyed by rule name. */
export const rules = Object.fromEntries(
	ruleMeta.map((rule) => [rule.name, join(root, "rules", rule.file)]),
);

/** Absolute paths to recommended rules, in stable order. */
export const recommendedPluginPaths = ruleMeta
	.filter((rule) => rule.recommended)
	.map((rule) => join(root, "rules", rule.file));

/** Absolute paths to every rule, including those disabled in eslint-plugin-sonarjs recommended. */
export const allPluginPaths = ruleMeta.map((rule) =>
	join(root, "rules", rule.file),
);

export function pluginConfig(options = {}) {
	const includeOptional = options.includeOptional === true;
	const paths = includeOptional ? allPluginPaths : recommendedPluginPaths;
	return {
		plugins: paths,
	};
}
