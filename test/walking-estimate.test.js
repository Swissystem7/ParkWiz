const test = require("node:test");
const assert = require("node:assert/strict");
const {
	walkingSeconds,
	nearestExit,
	rankSpotsByWalk,
} = require("../src/lib/walking-estimate");

test("1. basic distance walking seconds calculation", () => {
	// Distance 12 meters, default speed 1.2 m/s, detour 1.3 => 12 * 1.3 / 1.2 = 13 seconds
	const from = { x: 0, y: 0 };
	const to = { x: 0, y: 12 };
	const sec = walkingSeconds(from, to);
	assert.strictEqual(sec, 13);
});

test("2. speed and detour options and invalid option fallbacks", () => {
	const from = { x: 0, y: 0 };
	const to = { x: 0, y: 10 };
	// Custom speed 2.0, detour 1.0 => 10 * 1.0 / 2.0 = 5 seconds
	assert.strictEqual(
		walkingSeconds(from, to, { speedMps: 2, detourFactor: 1 }),
		5,
	);

	// Invalid speed (0 or negative or non-number) defaults to 1.2; invalid detour (< 1 or non-number) defaults to 1.3
	assert.strictEqual(
		walkingSeconds(from, to, { speedMps: 0 }),
		Math.round((10 * 1.3) / 1.2),
	);
	assert.strictEqual(
		walkingSeconds(from, to, { speedMps: -5, detourFactor: 0.5 }),
		Math.round((10 * 1.3) / 1.2),
	);
});

test("3. invalid points return null", () => {
	const valid = { x: 0, y: 0 };
	assert.strictEqual(walkingSeconds(null, valid), null);
	assert.strictEqual(walkingSeconds(valid, undefined), null);
	assert.strictEqual(walkingSeconds({ x: "abc", y: 0 }, valid), null);
	assert.strictEqual(walkingSeconds(valid, { x: 1, y: NaN }), null);
});

test("4. nearest exit and tie-break by id ascending", () => {
	const spot = { x: 0, y: 0 };
	const exits = [
		{ id: "B", x: 0, y: 10 },
		{ id: "A", x: 0, y: 10 }, // Same distance/seconds as B, but id "A" sorts before "B"
	];
	const result = nearestExit(spot, exits);
	assert.strictEqual(result.id, "A");
	assert.strictEqual(result.meters, 10);
	assert.strictEqual(typeof result.seconds, "number");
});

test("5. no valid exits returns null", () => {
	const spot = { x: 0, y: 0 };
	assert.strictEqual(nearestExit(spot, []), null);
	assert.strictEqual(
		nearestExit(spot, [{ id: "X", x: "invalid", y: 0 }]),
		null,
	);
	assert.strictEqual(nearestExit(null, [{ id: "X", x: 0, y: 0 }]), null);
	assert.strictEqual(nearestExit(spot, null), null);
});

test("6. rank spots by walk excluding occupied spots", () => {
	const exits = [{ id: "E1", x: 0, y: 0 }];
	const spots = [
		{ id: "S3", x: 30, y: 0 },
		{ id: "S1", x: 10, y: 0 },
		{ id: "S2", x: 20, y: 0, occupied: true },
		{ id: "S4", x: 10, y: 0, status: "occupied" },
	];

	const ranked = rankSpotsByWalk(spots, exits);
	// S2 and S4 are occupied/status occupied and excluded.
	// S1 is closer than S3.
	assert.strictEqual(ranked.length, 2);
	assert.strictEqual(ranked[0].id, "S1");
	assert.strictEqual(ranked[1].id, "S3");
	assert.strictEqual(ranked[0].exitId, "E1");
	assert.strictEqual(ranked[1].exitId, "E1");
});

test("7. malformed entries are skipped during ranking and nearest exit", () => {
	const exits = [{ id: "E1", x: 0, y: 0 }];
	const spots = [
		null,
		undefined,
		{ id: "S1", x: 10, y: 0 },
		{ x: 20, y: 0 }, // missing id
		{ id: "S2", x: "bad", y: 0 },
	];

	const ranked = rankSpotsByWalk(spots, exits);
	assert.strictEqual(ranked.length, 1);
	assert.strictEqual(ranked[0].id, "S1");
});

test("8. non-array input returns empty array for ranking", () => {
	const exits = [{ id: "E1", x: 0, y: 0 }];
	assert.deepEqual(rankSpotsByWalk(null, exits), []);
	assert.deepEqual(rankSpotsByWalk("not-array", exits), []);
	assert.deepEqual(rankSpotsByWalk([], null), []);
	assert.deepEqual(rankSpotsByWalk([], "not-array"), []);
});

test("9. sorting ranks by seconds then id ascending", () => {
	const exits = [{ id: "E1", x: 0, y: 0 }];
	const spots = [
		{ id: "Z", x: 10, y: 0 },
		{ id: "M", x: 10, y: 0 },
		{ id: "A", x: 10, y: 0 },
	];

	const ranked = rankSpotsByWalk(spots, exits);
	assert.strictEqual(ranked.length, 3);
	// All have same seconds (10 * 1.3 / 1.2 = 11 sec), so sorted by id: A, M, Z
	assert.strictEqual(ranked[0].id, "A");
	assert.strictEqual(ranked[1].id, "M");
	assert.strictEqual(ranked[2].id, "Z");
});

test("10. nearestExit skips id-less exits and keeps the closest of several", () => {
	const spot = { x: 0, y: 0 };
	const exits = [
		{ x: 0, y: 1 }, // no id: skipped
		"not-an-object",
		{ id: "far", x: 0, y: 50 },
		{ id: "near", x: 0, y: 5 },
	];
	const result = nearestExit(spot, exits);
	assert.strictEqual(result.id, "near");
	assert.strictEqual(result.meters, 5);
});

test("11. rankSpotsByWalk skips spots when no exit is usable", () => {
	const ranked = rankSpotsByWalk(
		[{ id: "S1", x: 0, y: 0 }],
		[{ id: "E1", x: "bad", y: 0 }],
	);
	assert.deepStrictEqual(ranked, []);
});

test("12. nearestExit skips an exit whose walk cannot be computed", () => {
	// Load a fresh copy wired to a coordinate parser that stops parsing
	// after the first two calls, so walkingSeconds returns null for the exit.
	const parserPath = require.resolve("../src/lib/parseSpotCoordinates");
	const modPath = require.resolve("../src/lib/walking-estimate");
	const realParser = require(parserPath);
	const savedParser = require.cache[parserPath];
	const savedMod = require.cache[modPath];
	let calls = 0;
	require.cache[parserPath] = {
		...savedParser,
		exports: {
			...realParser,
			parseSpotCoordinates(v) {
				calls += 1;
				return calls <= 2 ? realParser.parseSpotCoordinates(v) : null;
			},
		},
	};
	delete require.cache[modPath];
	try {
		const fresh = require(modPath);
		assert.strictEqual(
			fresh.nearestExit({ x: 0, y: 0 }, [{ id: "E1", x: 0, y: 3 }]),
			null,
		);
	} finally {
		require.cache[parserPath] = savedParser;
		require.cache[modPath] = savedMod;
	}
});
