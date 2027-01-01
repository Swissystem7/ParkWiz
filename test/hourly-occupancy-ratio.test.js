const test = require("node:test");
const assert = require("node:assert/strict");
const { hourlyOccupancyRatio } = require("../src/lib/hourly-occupancy-ratio");

const utc = (year, month, day, hour, minute = 0) =>
	Date.UTC(year, month - 1, day, hour, minute, 0, 0);

test("computes occupied ratio per hour across multiple hours", () => {
	const samples = [
		{ occupied: true, at: utc(2026, 5, 10, 8, 5) },
		{ occupied: false, at: utc(2026, 5, 10, 8, 35) },
		{ occupied: true, at: utc(2026, 5, 10, 14, 0) },
		{ occupied: true, at: utc(2026, 5, 10, 14, 15) },
		{ occupied: true, at: utc(2026, 5, 10, 14, 45) },
		{ occupied: false, at: utc(2026, 5, 10, 14, 59) },
		{ occupied: false, at: utc(2026, 5, 10, 20, 10) },
	];

	const result = hourlyOccupancyRatio(samples);

	assert.equal(result.length, 24);
	assert.deepEqual(result[8], { hour: 8, samples: 2, occupiedShare: 0.5 });
	assert.deepEqual(result[14], { hour: 14, samples: 4, occupiedShare: 0.75 });
	assert.deepEqual(result[20], { hour: 20, samples: 1, occupiedShare: 0 });
});

test("rounds occupiedShare to 3 decimal places", () => {
	const samples = [
		// Hour 9: 1/3 -> 0.333
		{ occupied: true, at: utc(2026, 5, 10, 9, 0) },
		{ occupied: false, at: utc(2026, 5, 10, 9, 10) },
		{ occupied: false, at: utc(2026, 5, 10, 9, 20) },
		// Hour 10: 2/3 -> 0.667
		{ occupied: true, at: utc(2026, 5, 10, 10, 0) },
		{ occupied: true, at: utc(2026, 5, 10, 10, 10) },
		{ occupied: false, at: utc(2026, 5, 10, 10, 20) },
		// Hour 11: 1/6 -> 0.167
		{ occupied: true, at: utc(2026, 5, 10, 11, 0) },
		{ occupied: false, at: utc(2026, 5, 10, 11, 5) },
		{ occupied: false, at: utc(2026, 5, 10, 11, 10) },
		{ occupied: false, at: utc(2026, 5, 10, 11, 15) },
		{ occupied: false, at: utc(2026, 5, 10, 11, 20) },
		{ occupied: false, at: utc(2026, 5, 10, 11, 25) },
	];

	const result = hourlyOccupancyRatio(samples);

	assert.equal(result[9].occupiedShare, 0.333);
	assert.equal(result[10].occupiedShare, 0.667);
	assert.equal(result[11].occupiedShare, 0.167);
});

test("empty hours return 0 samples and 0 occupiedShare", () => {
	const result = hourlyOccupancyRatio([
		{ occupied: true, at: utc(2026, 5, 10, 12, 0) },
	]);

	assert.equal(result.length, 24);
	for (let hour = 0; hour < 24; hour += 1) {
		if (hour === 12) {
			assert.deepEqual(result[hour], {
				hour: 12,
				samples: 1,
				occupiedShare: 1,
			});
		} else {
			assert.deepEqual(result[hour], {
				hour,
				samples: 0,
				occupiedShare: 0,
			});
		}
	}
});

test("offsetMinutes shifts sample hours for positive, negative, and fractional offsets", () => {
	const samples = [
		{ occupied: true, at: utc(2026, 5, 10, 10, 45) },
		{ occupied: false, at: utc(2026, 5, 10, 10, 50) },
	];

	// +120 min (UTC+2): 10:45 -> 12:45
	const plusTwo = hourlyOccupancyRatio(samples, 120);
	assert.deepEqual(plusTwo[12], { hour: 12, samples: 2, occupiedShare: 0.5 });
	assert.equal(plusTwo[10].samples, 0);

	// -180 min (UTC-3): 10:45 -> 07:45
	const minusThree = hourlyOccupancyRatio(samples, -180);
	assert.deepEqual(minusThree[7], { hour: 7, samples: 2, occupiedShare: 0.5 });

	// +330 min (UTC+5:30): 10:45 -> 16:15
	const india = hourlyOccupancyRatio(samples, 330);
	assert.deepEqual(india[16], { hour: 16, samples: 2, occupiedShare: 0.5 });
});

test("ignores malformed samples", () => {
	const validAt = utc(2026, 5, 10, 15, 0);
	const samples = [
		null,
		undefined,
		"not-an-object",
		42,
		{},
		{ occupied: 1, at: validAt },
		{ occupied: "true", at: validAt },
		{ occupied: null, at: validAt },
		{ occupied: true, at: "1700000000000" },
		{ occupied: true, at: Number.NaN },
		{ occupied: true, at: Number.POSITIVE_INFINITY },
		{ occupied: false, at: Number.NEGATIVE_INFINITY },
		{ occupied: true, at: validAt },
		{ occupied: false, at: validAt + 60_000 },
	];

	const result = hourlyOccupancyRatio(samples);

	assert.deepEqual(result[15], { hour: 15, samples: 2, occupiedShare: 0.5 });
	const totalSamples = result.reduce((sum, row) => sum + row.samples, 0);
	assert.equal(totalSamples, 2);
});

test("wraps hours cleanly across midnight in both directions", () => {
	const samples = [
		// 23:30 UTC + 60 min -> 00:30 next day (hour 0)
		{ occupied: true, at: utc(2026, 5, 10, 23, 30) },
		// 00:15 UTC - 90 min -> 22:45 previous day (hour 22)
		{ occupied: false, at: utc(2026, 5, 10, 0, 15) },
	];

	const forward = hourlyOccupancyRatio([samples[0]], 60);
	assert.deepEqual(forward[0], { hour: 0, samples: 1, occupiedShare: 1 });
	assert.equal(forward[23].samples, 0);

	const backward = hourlyOccupancyRatio([samples[1]], -90);
	assert.deepEqual(backward[22], { hour: 22, samples: 1, occupiedShare: 0 });
	assert.equal(backward[0].samples, 0);

	// Pre-epoch timestamp: 1969-12-31T23:30:00Z -> hour 23
	const preEpoch = hourlyOccupancyRatio([{ occupied: true, at: -1_800_000 }]);
	assert.deepEqual(preEpoch[23], { hour: 23, samples: 1, occupiedShare: 1 });
});

test("returns 24 zero rows for non-array input", () => {
	for (const input of [null, undefined, 123, "samples", {}, true]) {
		const result = hourlyOccupancyRatio(input);
		assert.equal(result.length, 24);
		for (let hour = 0; hour < 24; hour += 1) {
			assert.deepEqual(result[hour], {
				hour,
				samples: 0,
				occupiedShare: 0,
			});
		}
	}
});

test("does not mutate input array or sample objects", () => {
	const sampleA = Object.freeze({
		occupied: true,
		at: utc(2026, 5, 10, 7, 15),
	});
	const sampleB = Object.freeze({
		occupied: false,
		at: utc(2026, 5, 10, 7, 45),
	});
	const samples = Object.freeze([sampleA, sampleB]);

	const result = hourlyOccupancyRatio(samples, 60);

	assert.deepEqual(result[8], { hour: 8, samples: 2, occupiedShare: 0.5 });
	assert.deepEqual(samples, [
		{ occupied: true, at: utc(2026, 5, 10, 7, 15) },
		{ occupied: false, at: utc(2026, 5, 10, 7, 45) },
	]);
});

test("defaults non-finite offsetMinutes to 0", () => {
	const samples = [{ occupied: true, at: utc(2026, 5, 10, 6, 0) }];

	for (const badOffset of [undefined, null, Number.NaN, Infinity, "60"]) {
		const result = hourlyOccupancyRatio(samples, badOffset);
		assert.deepEqual(result[6], { hour: 6, samples: 1, occupiedShare: 1 });
	}
});

test("samples whose shifted time overflows are skipped", () => {
	assert.deepEqual(
		hourlyOccupancyRatio([{ occupied: true, at: Number.MAX_VALUE }], Number.MAX_VALUE / 60000),
		hourlyOccupancyRatio([]),
	);
});
