import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { rules } from "../../index.js";

const execFileAsync = promisify(execFile);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const biomeBin = resolve(root, "node_modules", ".bin", "biome");

const tempRoot = mkdtempSync(join(tmpdir(), "biome-plugin-sonarjs-"));

process.on("exit", () => {
	try {
		rmSync(tempRoot, { recursive: true, force: true });
	} catch {
		// ignore cleanup errors
	}
});

let fileCounter = 0;

function extractJson(raw) {
	const start = raw.indexOf("{");
	const end = raw.lastIndexOf("}");
	if (start < 0 || end <= start) {
		throw new Error("no json object in biome output");
	}
	return JSON.parse(raw.slice(start, end + 1));
}

function diagnosticText(diagnostic) {
	if (typeof diagnostic.message === "string") {
		return diagnostic.message;
	}
	if (Array.isArray(diagnostic.message)) {
		return diagnostic.message
			.map((part) => {
				if (typeof part === "string") {
					return part;
				}
				if (part && typeof part.content === "string") {
					return part.content;
				}
				return JSON.stringify(part);
			})
			.join("");
	}
	if (diagnostic.message && typeof diagnostic.message.content === "string") {
		return diagnostic.message.content;
	}
	return JSON.stringify(diagnostic.message ?? diagnostic);
}

export async function runRule(ruleName, code, options = {}) {
	const gritPath = rules[ruleName];
	if (!gritPath) {
		throw new Error(`Unknown rule: ${ruleName}`);
	}

	const configDir = join(tempRoot, `config-${ruleName}`);
	mkdirSync(configDir, { recursive: true });
	writeFileSync(
		join(configDir, "biome.json"),
		JSON.stringify(
			{
				$schema: "https://biomejs.dev/schemas/2.5.10/schema.json",
				plugins: [gritPath],
				formatter: { enabled: false },
				assist: { enabled: false },
				linter: {
					enabled: true,
					rules: { recommended: false },
				},
			},
			null,
			2,
		),
	);

	const ext = options.ext ?? "js";
	const inputFile = join(tempRoot, `input_${fileCounter++}.${ext}`);
	writeFileSync(inputFile, code);

	const args = [
		"lint",
		"--reporter=json",
		"--colors=off",
		`--config-path=${configDir}`,
		inputFile,
	];

	let stdout = "";
	let stderr = "";
	try {
		({ stdout, stderr } = await execFileAsync(biomeBin, args, {
			encoding: "utf8",
			maxBuffer: 4 * 1024 * 1024,
			timeout: 25_000,
		}));
	} catch (error) {
		stdout = String(error.stdout ?? "");
		stderr = String(error.stderr ?? "");
	}

	const raw = stdout || stderr;
	let parsed;
	try {
		parsed = extractJson(raw);
	} catch {
		return {
			ok: false,
			diagnostics: [],
			messages: [],
			raw,
			stderr,
		};
	}

	const diagnostics = parsed.diagnostics ?? [];
	const pluginDiagnostics = diagnostics.filter((diagnostic) => {
		const category = diagnostic.category ?? "";
		return category === "plugin" || String(category).startsWith("plugin/");
	});

	return {
		ok: true,
		diagnostics: pluginDiagnostics,
		messages: pluginDiagnostics.map(diagnosticText),
		allDiagnostics: diagnostics,
		raw,
		stderr,
	};
}
