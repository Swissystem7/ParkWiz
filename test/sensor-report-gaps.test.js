'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sensorReportGaps } = require('../src/lib/sensor-report-gaps');

test('gap above threshold is counted', () => {
	const reports = [
		{ spotId: 'A-1', at: 1000 },
		{ spotId: 'A-1', at: 3500 }, // diff 2500 > maxGapMs 2000
	];
	const res = sensorReportGaps(reports, 2000);
	assert.deepEqual(res, [{ spotId: 'A-1', gaps: 1, largestGapMs: 2500 }]);
});

test('gap equal to threshold is not counted', () => {
	const reports = [
		{ spotId: 'A-1', at: 1000 },
		{ spotId: 'A-1', at: 3000 }, // diff 2000 not > maxGapMs 2000
	];
	const res = sensorReportGaps(reports, 2000);
	assert.deepEqual(res, []);
});

test('largest gap is correctly tracked across multiple gaps', () => {
	const reports = [
		{ spotId: 'A-1', at: 1000 },
		{ spotId: 'A-1', at: 4000 }, // diff 3000
		{ spotId: 'A-1', at: 8500 }, // diff 4500
	];
	const res = sensorReportGaps(reports, 2000);
	assert.deepEqual(res, [{ spotId: 'A-1', gaps: 2, largestGapMs: 4500 }]);
});

test('several spots are ordered by largestGapMs descending then spotId ascending', () => {
	const reports = [
		{ spotId: 'B-2', at: 1000 },
		{ spotId: 'B-2', at: 4000 }, // diff 3000
		{ spotId: 'A-1', at: 1000 },
		{ spotId: 'A-1', at: 6000 }, // diff 5000 (largest)
		{ spotId: 'B-1', at: 1000 },
		{ spotId: 'B-1', at: 6000 }, // diff 5000 (largest, ties A-1)
	];
	const res = sensorReportGaps(reports, 2000);
	assert.deepEqual(res, [
		{ spotId: 'A-1', gaps: 1, largestGapMs: 5000 },
		{ spotId: 'B-1', gaps: 1, largestGapMs: 5000 },
		{ spotId: 'B-2', gaps: 1, largestGapMs: 3000 },
	]);
});

test('malformed reports are ignored', () => {
	const reports = [
		null,
		undefined,
		{ spotId: '', at: 1000 },
		{ spotId: 'A-1', at: NaN },
		{ spotId: 'A-1', at: 'invalid' },
		{ spotId: 'A-1', at: 1000 },
		{ spotId: 'A-1', at: 3500 },
	];
	const res = sensorReportGaps(reports, 2000);
	assert.deepEqual(res, [{ spotId: 'A-1', gaps: 1, largestGapMs: 2500 }]);
});

test('invalid maxGapMs returns empty array', () => {
	const reports = [
		{ spotId: 'A-1', at: 1000 },
		{ spotId: 'A-1', at: 5000 },
	];
	assert.deepEqual(sensorReportGaps(reports, 0), []);
	assert.deepEqual(sensorReportGaps(reports, -100), []);
	assert.deepEqual(sensorReportGaps(reports, NaN), []);
	assert.deepEqual(sensorReportGaps(reports, Infinity), []);
	assert.deepEqual(sensorReportGaps(reports, '2000'), []);
});

test('non-array input returns empty array', () => {
	assert.deepEqual(sensorReportGaps(null, 2000), []);
	assert.deepEqual(sensorReportGaps(undefined, 2000), []);
	assert.deepEqual(sensorReportGaps({}, 2000), []);
	assert.deepEqual(sensorReportGaps('reports', 2000), []);
});

test('inputs are not mutated', () => {
	const reports = [
		{ spotId: 'B-1', at: 3000 },
		{ spotId: 'A-1', at: 1000 },
		{ spotId: 'A-1', at: 5000 },
	];
	const reportsCopy = JSON.parse(JSON.stringify(reports));
	sensorReportGaps(reports, 2000);
	assert.deepEqual(reports, reportsCopy);
});
