import assert from "node:assert/strict";
import { test } from "node:test";
import { runRule } from "./helpers/biome-runner.js";

async function assertReports(rule, code, snippet) {
	const result = await runRule(rule, code);
	assert.equal(result.ok, true, result.raw || result.stderr);
	assert.ok(
		result.messages.length > 0,
		`expected diagnostics for ${rule}, got: ${result.raw}`,
	);
	if (snippet) {
		assert.ok(
			result.messages.some((message) => message.includes(snippet)),
			`expected a message containing ${JSON.stringify(snippet)}, got ${JSON.stringify(result.messages)}`,
		);
	}
}

async function assertClean(rule, code) {
	const result = await runRule(rule, code);
	assert.equal(result.ok, true, result.raw || result.stderr);
	assert.equal(
		result.messages.length,
		0,
		`expected no diagnostics for ${rule}, got ${JSON.stringify(result.messages)}\n${result.raw}`,
	);
}

async function assertReportCount(rule, code, count) {
	const result = await runRule(rule, code);
	assert.equal(result.ok, true, result.raw || result.stderr);
	assert.equal(
		result.messages.length,
		count,
		`expected ${count} diagnostic(s) for ${rule}, got ${JSON.stringify(result.messages)}`,
	);
}

test("no-all-duplicated-branches flags identical if/else bodies", async () => {
	await assertReports(
		"no-all-duplicated-branches",
		`function f(b) {
  if (b == 0) {
    doOneMoreThing();
  } else {
    doOneMoreThing();
  }
}
`,
		"identical implementation",
	);
});

test("no-all-duplicated-branches flags identical ternary branches", async () => {
	await assertReports(
		"no-all-duplicated-branches",
		"const a = b === 0 ? getValue() : getValue();\n",
		"identical implementation",
	);
});

test("no-all-duplicated-branches allows different branches", async () => {
	await assertClean(
		"no-all-duplicated-branches",
		`function f(b) {
  if (b == 0) {
    doOne();
  } else {
    doTwo();
  }
}
`,
	);
});

test("no-duplicated-branches flags repeated else-if bodies", async () => {
	await assertReports(
		"no-duplicated-branches",
		`function f(a) {
  if (a >= 0 && a < 10) {
    doFirstThing();
    doTheThing();
  } else if (a >= 10 && a < 20) {
    doTheOtherThing();
  } else if (a >= 20 && a < 50) {
    doFirstThing();
    doTheThing();
  }
}
`,
		"duplicates the implementation",
	);
});

test("no-identical-conditions flags repeated else-if tests", async () => {
	await assertReports(
		"no-identical-conditions",
		`function f(a, b) {
  if (a) {
    foo();
  } else if (b) {
    bar();
  } else if (b) {
    baz();
  }
}
`,
		"same condition",
	);
});

test("no-identical-conditions allows distinct tests", async () => {
	await assertClean(
		"no-identical-conditions",
		`function f(a, b, c) {
  if (a) {
    foo();
  } else if (b) {
    bar();
  } else if (c) {
    baz();
  }
}
`,
	);
});

test("no-identical-expressions flags duplicated operands", async () => {
	await assertReports(
		"no-identical-expressions",
		"const x = a && a;\nconst y = n - n;\n",
		"Identical expressions",
	);
});

test("no-identical-expressions allows 1 << 1", async () => {
	await assertClean("no-identical-expressions", "const mask = 1 << 1;\n");
});

test("no-identical-expressions allows distinct operands", async () => {
	await assertClean("no-identical-expressions", "const x = a && b;\n");
});

test("elseif-without-else flags a chain with no final else", async () => {
	await assertReports(
		"elseif-without-else",
		`function f(x) {
  if (x == 0) {
    doSomething();
  } else if (x == 1) {
    doSomethingElse();
  }
}
`,
		"else clause",
	);
});

test("elseif-without-else allows a final else", async () => {
	await assertClean(
		"elseif-without-else",
		`function f(x) {
  if (x == 0) {
    doSomething();
  } else if (x == 1) {
    doSomethingElse();
  } else {
    throw new Error("unexpected");
  }
}
`,
	);
});

test("no-nested-switch flags an inner switch", async () => {
	await assertReports(
		"no-nested-switch",
		`function f(a, b) {
  switch (a) {
    case 1:
      switch (b) {
        case 2:
          return 3;
      }
  }
}
`,
		"nest switch",
	);
});

test("no-nested-switch allows a single switch", async () => {
	await assertClean(
		"no-nested-switch",
		`function f(a) {
  switch (a) {
    case 1:
      return 2;
    case 2:
      return 3;
    default:
      return 0;
  }
}
`,
	);
});

test("no-nested-template-literals flags nested templates", async () => {
	await assertReports(
		"no-nested-template-literals",
		"const message = `I have ${color ? `${count} ${color}` : count} apples`;\n",
		"nest template",
	);
});

test("no-nested-template-literals allows a flat template", async () => {
	await assertClean(
		"no-nested-template-literals",
		"const apples = `${count} ${color}`;\nconst message = `I have ${apples} apples`;\n",
	);
});

test("no-small-switch flags a one-case switch", async () => {
	await assertReports(
		"no-small-switch",
		`function f(variable) {
  switch (variable) {
    case 0:
      doSomething();
      break;
    default:
      doSomethingElse();
      break;
  }
}
`,
		"fewer than 3 case",
	);
});

test("no-small-switch allows three cases", async () => {
	await assertClean(
		"no-small-switch",
		`function f(variable) {
  switch (variable) {
    case 0:
      doSomething();
      break;
    case 1:
      doAnother();
      break;
    case 2:
      doThird();
      break;
  }
}
`,
	);
});

test("no-inverted-boolean-check flags negated equality", async () => {
	await assertReports(
		"no-inverted-boolean-check",
		`function f(a) {
  if (!(a === 2)) {
    doSomething();
  }
}
`,
		"Invert this comparison",
	);
});

test("no-inverted-boolean-check allows a direct inequality", async () => {
	await assertClean(
		"no-inverted-boolean-check",
		`function f(a) {
  if (a !== 2) {
    doSomething();
  }
}
`,
	);
});

test("no-redundant-boolean flags comparisons to true/false", async () => {
	await assertReports(
		"no-redundant-boolean",
		`function f(booleanMethod) {
  if (booleanMethod() == true) {
    doSomething();
  }
}
`,
		"redundant boolean",
	);
});

test("no-redundant-boolean allows a bare boolean test", async () => {
	await assertClean(
		"no-redundant-boolean",
		`function f(booleanMethod) {
  if (booleanMethod()) {
    doSomething();
  }
}
`,
	);
});

test("prefer-immediate-return flags a temporary before return", async () => {
	await assertReports(
		"prefer-immediate-return",
		`function ms(hours, minutes, seconds) {
  const duration = ((hours * 60 + minutes) * 60 + seconds) * 1000;
  return duration;
}
`,
		"temporary variable",
	);
});

test("prefer-immediate-return allows a direct return", async () => {
	await assertClean(
		"prefer-immediate-return",
		`function ms(hours, minutes, seconds) {
  return ((hours * 60 + minutes) * 60 + seconds) * 1000;
}
`,
	);
});

test("prefer-single-boolean-return flags if/else boolean returns", async () => {
	await assertReports(
		"prefer-single-boolean-return",
		`function f(expression) {
  if (expression) {
    return true;
  } else {
    return false;
  }
}
`,
		"boolean expression directly",
	);
});

test("prefer-single-boolean-return allows returning the expression", async () => {
	await assertClean(
		"prefer-single-boolean-return",
		`function f(expression) {
  return expression;
}
`,
	);
});

test("prefer-object-literal flags empty object then assignment", async () => {
	await assertReports(
		"prefer-object-literal",
		`function f() {
  let person = {};
  person.name = "Bob";
  person.age = 18;
  return person;
}
`,
		"object with a literal",
	);
});

test("prefer-object-literal allows an object literal", async () => {
	await assertClean(
		"prefer-object-literal",
		`function f() {
  const person = { name: "Bob", age: 18 };
  return person;
}
`,
	);
});

test("no-redundant-jump flags continue at the end of a loop", async () => {
	await assertReports(
		"no-redundant-jump",
		`function f(items) {
  for (const item of items) {
    doSomething(item);
    continue;
  }
}
`,
		"continue is redundant",
	);
});

test("no-redundant-jump allows continue in the middle of a loop", async () => {
	await assertClean(
		"no-redundant-jump",
		`function f(items) {
  for (const item of items) {
    if (skip(item)) {
      continue;
    }
    doSomething(item);
  }
}
`,
	);
});

test("no-redundant-jump reports the trailing continue, not an earlier guard continue", async () => {
	await assertReportCount(
		"no-redundant-jump",
		`function f(items) {
  for (const item of items) {
    if (skip(item)) {
      continue;
    }
    doSomething(item);
    continue;
  }
}
`,
		1,
	);
});

test("no-duplicated-branches flags an adjacent duplicate even with a trailing else", async () => {
	await assertReports(
		"no-duplicated-branches",
		`function f(a, b) {
  if (a) {
    doX();
  } else if (b) {
    doX();
  } else {
    doY();
  }
}
`,
		"duplicates the implementation",
	);
});

test("no-identical-conditions flags an adjacent duplicate even with a trailing else", async () => {
	await assertReports(
		"no-identical-conditions",
		`function f(a, b) {
  if (a) {
    doX();
  } else if (a) {
    doY();
  } else {
    doZ();
  }
}
`,
		"same condition",
	);
});

test("no-identical-conditions flags a duplicate that skips one branch", async () => {
	await assertReports(
		"no-identical-conditions",
		`function f(a, b) {
  if (a) {
    doX();
  } else if (b) {
    doY();
  } else if (a) {
    doZ();
  }
}
`,
		"same condition",
	);
});

test("no-identical-conditions allows a chain with no repeated conditions", async () => {
	await assertClean(
		"no-identical-conditions",
		`function f(a, b, c) {
  if (a) {
    doX();
  } else if (b) {
    doY();
  } else if (c) {
    doZ();
  }
}
`,
	);
});

test("no-nested-switch does not false-positive on the word 'switch' in a comment", async () => {
	await assertClean(
		"no-nested-switch",
		`function f(a) {
  switch (a) {
    case 1:
      // just a switch of topic, not nested
      return 1;
    default:
      return 0;
  }
}
`,
	);
});

test("no-nested-switch still flags a real nested switch", async () => {
	await assertReports(
		"no-nested-switch",
		`function f(a, b) {
  switch (a) {
    case 1:
      switch (b) {
        case 2:
          return 1;
      }
      break;
    default:
      return 0;
  }
}
`,
		"nest switch",
	);
});

test("no-small-switch does not miss a small switch because of the word 'case' in a string", async () => {
	await assertReports(
		"no-small-switch",
		`function f(x) {
  switch (x) {
    case 1:
      log("just in case, log this");
      break;
    case 2:
      log("another case just in case");
      break;
  }
}
`,
		"fewer than 3",
	);
});

test("no-small-switch allows a switch with 3 or more cases", async () => {
	await assertClean(
		"no-small-switch",
		`function f(x) {
  switch (x) {
    case 1:
      return 1;
    case 2:
      return 2;
    case 3:
      return 3;
  }
}
`,
	);
});

test("prefer-single-boolean-return flags the no-else form", async () => {
	await assertReports(
		"prefer-single-boolean-return",
		`function f(cond) {
  if (cond) {
    return true;
  }
  return false;
}
`,
		"boolean expression directly",
	);
});

test("prefer-single-boolean-return flags the negated no-else form", async () => {
	await assertReports(
		"prefer-single-boolean-return",
		`function f(cond) {
  if (cond) {
    return false;
  }
  return true;
}
`,
		"negated boolean expression",
	);
});

test("prefer-single-boolean-return allows a jump when another statement is in between", async () => {
	await assertClean(
		"prefer-single-boolean-return",
		`function f(cond) {
  if (cond) {
    return true;
  }
  doSomethingElse();
  return false;
}
`,
	);
});

test("no-redundant-boolean flags != and !== comparisons to true/false", async () => {
	await assertReportCount(
		"no-redundant-boolean",
		`function f(a, b, c, d) {
  return a != true && b !== true && c != false && d !== false;
}
`,
		4,
	);
});
