#!/usr/bin/env node

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { allPluginPaths, recommendedPluginPaths, ruleMeta } from "./index.js";

const root = dirname(fileURLToPath(import.meta.url));

function printHelp() {
	process.stdout.write(`biome-plugin-sonarjs

Usage:
  biome-sonarjs rules              List ported rules
  biome-sonarjs paths [--all]      Print plugin paths for biome.json
  biome-sonarjs init [--all]       Add recommended (or all) rules to ./biome.json

Biome 2.0+ loads each .grit file as a plugin. Example:

{
  "plugins": [
    "./node_modules/biome-plugin-sonarjs/rules/no-nested-switch.grit"
  ]
}

On Biome versions that resolve package manifests, you can also use:

{
  "plugins": ["biome-plugin-sonarjs"]
}
`);
}

function toProjectPaths(absPaths) {
	return absPaths.map((abs) => {
		const fromCwd = relative(process.cwd(), abs);
		if (!fromCwd.startsWith("..")) {
			return fromCwd.startsWith(".") ? fromCwd : `./${fromCwd}`;
		}
		const fromPkg = relative(root, abs);
		return `./node_modules/biome-plugin-sonarjs/${fromPkg}`;
	});
}

function parseArgs(argv) {
	const command = argv[0] ?? "help";
	const all = argv.includes("--all");
	return { command, all };
}

function listRules() {
	for (const rule of ruleMeta) {
		const rec = rule.recommended ? "recommended" : "optional";
		const fix = rule.fixable ? " fixable" : "";
		process.stdout.write(
			`${rule.name.padEnd(32)} ${rec.padEnd(12)}${fix}  (${rule.eslint})\n`,
		);
	}
}

function printPaths(all) {
	const paths = toProjectPaths(all ? allPluginPaths : recommendedPluginPaths);
	process.stdout.write(`${JSON.stringify({ plugins: paths }, null, 2)}\n`);
}

function initBiomeJson(all) {
	const configPath = join(process.cwd(), "biome.json");
	const jsoncPath = join(process.cwd(), "biome.jsonc");
	const target = existsSync(configPath)
		? configPath
		: existsSync(jsoncPath)
			? jsoncPath
			: configPath;

	let config = {};
	if (existsSync(target)) {
		const raw = readFileSync(target, "utf8");
		try {
			config = JSON.parse(raw);
		} catch {
			process.stderr.write(
				`Could not parse ${target} as JSON. Convert comments to biome.json or merge plugins by hand.\n`,
			);
			process.exitCode = 1;
			return;
		}
	}

	const incoming = toProjectPaths(
		all ? allPluginPaths : recommendedPluginPaths,
	);
	const existing = Array.isArray(config.plugins) ? config.plugins : [];
	const existingPaths = new Set(
		existing.map((entry) => (typeof entry === "string" ? entry : entry.path)),
	);
	const merged = [...existing];
	for (const path of incoming) {
		if (!existingPaths.has(path)) {
			merged.push(path);
			existingPaths.add(path);
		}
	}

	config.$schema =
		config.$schema ?? "https://biomejs.dev/schemas/2.5.10/schema.json";
	config.plugins = merged;
	config.linter = config.linter ?? { enabled: true };

	writeFileSync(target, `${JSON.stringify(config, null, 2)}\n`);
	process.stdout.write(`Wrote ${merged.length} plugin path(s) to ${target}\n`);
}

const { command, all } = parseArgs(process.argv.slice(2));

switch (command) {
	case "rules":
		listRules();
		break;
	case "paths":
		printPaths(all);
		break;
	case "init":
		initBiomeJson(all);
		break;
	case "help":
	case "--help":
	case "-h":
		printHelp();
		break;
	default:
		process.stderr.write(`Unknown command: ${command}\n\n`);
		printHelp();
		process.exitCode = 1;
}
