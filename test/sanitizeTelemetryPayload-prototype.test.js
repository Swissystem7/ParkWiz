const test = require("node:test");
const assert = require("node:assert/strict");
const {
	ALLOWED_FIELDS,
	sanitizeTelemetryPayload,
} = require("../src/lib/sanitizeTelemetryPayload");

test("returns empty result for class instance with allowed fields", () => {
	class TelemetryRecord {
		constructor() {
			this.id = "A-01";
			this.status = "free";
		}
	}
	const payload = new TelemetryRecord();

	const result = sanitizeTelemetryPayload(payload);

	assert.deepStrictEqual(result, {
		sanitized: {},
		strippedFields: [],
		wasSanitized: false,
	});
	assert.strictEqual(payload.id, "A-01");
	assert.strictEqual(payload.status, "free");
});

test("returns empty result for a Date instance", () => {
	const payload = new Date();
	const result = sanitizeTelemetryPayload(payload);

	assert.deepStrictEqual(result, {
		sanitized: {},
		strippedFields: [],
		wasSanitized: false,
	});
});

test("returns empty result for a Map instance", () => {
	const payload = new Map([["id", "A-01"]]);
	const result = sanitizeTelemetryPayload(payload);

	assert.deepStrictEqual(result, {
		sanitized: {},
		strippedFields: [],
		wasSanitized: false,
	});
});

test("returns empty result for an object created with Object.create(prototype)", () => {
	const proto = { somefield: 1 };
	const payload = Object.create(proto);
	payload.id = "A-01";
	payload.status = "free";

	const result = sanitizeTelemetryPayload(payload);

	assert.deepStrictEqual(result, {
		sanitized: {},
		strippedFields: [],
		wasSanitized: false,
	});
	assert.strictEqual(payload.id, "A-01");
	assert.strictEqual(payload.status, "free");
});

test("processes Object.create(null) payload with allowed fields normally", () => {
	const firstAllowed = ALLOWED_FIELDS[0];
	const secondAllowed = ALLOWED_FIELDS[1] || "status";
	const payload = Object.create(null);
	payload[firstAllowed] = "A-01";
	payload[secondAllowed] = "free";
	payload.plate = "blocked-plate-value";

	const result = sanitizeTelemetryPayload(payload);

	assert.deepStrictEqual(result.sanitized, {
		[firstAllowed]: "A-01",
		[secondAllowed]: "free",
	});
	assert.deepStrictEqual(result.strippedFields, ["plate"]);
	assert.strictEqual(result.wasSanitized, true);
	assert.strictEqual(payload.plate, "blocked-plate-value");
});
