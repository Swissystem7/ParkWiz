const test = require("node:test");
const assert = require("node:assert/strict");
const { truncateLogMessage } = require("../src/lib/truncateLogMessage.js");

test("non-string message returns empty string", () => {
	assert.equal(truncateLogMessage(null), "");
	assert.equal(truncateLogMessage(undefined), "");
	assert.equal(truncateLogMessage(true), "");
	assert.equal(truncateLogMessage(42), "");
	assert.equal(truncateLogMessage({}), "");
	assert.equal(truncateLogMessage(["hi"]), "");
});

test("non-string message returns empty string regardless of maxLen", () => {
	assert.equal(truncateLogMessage(null, 2), "");
	assert.equal(truncateLogMessage(123, 0), "");
	assert.equal(truncateLogMessage(undefined, 200), "");
});

test("empty string returns empty string", () => {
	assert.equal(truncateLogMessage(""), "");
	assert.equal(truncateLogMessage("", 10), "");
	assert.equal(truncateLogMessage("", 0), "");
});

test("whitespace-only string returns empty string", () => {
	assert.equal(truncateLogMessage("   "), "");
	assert.equal(truncateLogMessage(" \t\n "), "");
});

test("surrounding whitespace is trimmed", () => {
	assert.equal(truncateLogMessage("  hello  "), "hello");
	assert.equal(truncateLogMessage("\t  hello world \n"), "hello world");
	assert.equal(truncateLogMessage("  hi  ", 10), "hi");
});

test("trimmed length equal to maxLen returns unchanged", () => {
	assert.equal(truncateLogMessage("abcd", 4), "abcd");
	assert.equal(truncateLogMessage("  abcd  ", 4), "abcd");
	assert.equal(truncateLogMessage("hello", 5), "hello");
});

test("trimmed length equal to default maxLen returns unchanged", () => {
	const message = "x".repeat(120);
	const result = truncateLogMessage(message);
	assert.equal(result, message);
	assert.equal(result.length, 120);
});

test("non-finite maxLen falls back to 120 for long message", () => {
	const expected = "x".repeat(117) + "...";
	assert.equal(truncateLogMessage("x".repeat(200), NaN), expected);
	assert.equal(truncateLogMessage("x".repeat(200), Infinity), expected);
	assert.equal(truncateLogMessage("x".repeat(200), -Infinity), expected);
});

test("non-finite maxLen falls back to 120 for short message", () => {
	assert.equal(truncateLogMessage("hi", NaN), "hi");
	assert.equal(truncateLogMessage("hi", Infinity), "hi");
	assert.equal(truncateLogMessage("hi", -Infinity), "hi");
});

test("non-number maxLen falls back to 120", () => {
	const expected = "x".repeat(117) + "...";
	assert.equal(truncateLogMessage("x".repeat(200), "20"), expected);
	assert.equal(truncateLogMessage("x".repeat(200), null), expected);
	assert.equal(truncateLogMessage("hi", null), "hi");
});

test("maxLen of 3 slices without ellipsis", () => {
	assert.equal(truncateLogMessage("abcdef", 3), "abc");
	assert.equal(truncateLogMessage("  abcdef  ", 3), "abc");
	assert.equal(truncateLogMessage("abc", 3), "abc");
});

test("maxLen below 3 slices without ellipsis", () => {
	assert.equal(truncateLogMessage("abcdef", 2), "ab");
	assert.equal(truncateLogMessage("abcdef", 1), "a");
	assert.equal(truncateLogMessage("ab", 2), "ab");
});

test("maxLen of 0 returns empty string", () => {
	assert.equal(truncateLogMessage("abcdef", 0), "");
	assert.equal(truncateLogMessage("hello", 0), "");
	assert.equal(truncateLogMessage("", 0), "");
});

test("negative maxLen returns empty string", () => {
	assert.equal(truncateLogMessage("abcdef", -1), "");
	assert.equal(truncateLogMessage("hello", -100), "");
	assert.equal(truncateLogMessage("  hello  ", -5), "");
});

test("longer message is cut to maxLen - 3 plus ellipsis", () => {
	assert.equal(truncateLogMessage("abcdefghij", 5), "ab...");
	assert.equal(truncateLogMessage("abcde", 4), "a...");
	assert.equal(
		truncateLogMessage("x".repeat(200), 20),
		"x".repeat(17) + "...",
	);
});

test("longer message result length equals maxLen", () => {
	const result = truncateLogMessage("x".repeat(200), 20);
	assert.equal(result.length, 20);
	assert.ok(result.endsWith("..."));
});

test("whitespace is trimmed before truncating a longer message", () => {
	assert.equal(
		truncateLogMessage("  " + "y".repeat(50) + "  ", 10),
		"y".repeat(7) + "...",
	);
});

test("default maxLen truncates longer message to 120 plus ellipsis", () => {
	const result = truncateLogMessage("x".repeat(200));
	assert.equal(result, "x".repeat(117) + "...");
	assert.equal(result.length, 120);
});

test("message just over maxLen truncates with ellipsis", () => {
	assert.equal(truncateLogMessage("abcde", 4), "a...");
	assert.equal(truncateLogMessage("  abcde  ", 4), "a...");
});
