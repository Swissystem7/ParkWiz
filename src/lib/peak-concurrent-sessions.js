'use strict';

function peakConcurrentSessions(sessions) {
	if (!Array.isArray(sessions) || sessions.length === 0) {
		return { peak: 0, atMs: null };
	}

	const events = [];

	for (let i = 0; i < sessions.length; i++) {
		const s = sessions[i];
		if (s === null || typeof s !== 'object') {
			continue;
		}
		const start = Number(s.startMs);
		const end = Number(s.endMs);

		if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
			continue;
		}

		events.push({ time: start, type: 1 }); // arrival (+1 active)
		events.push({ time: end, type: -1 });   // departure (-1 active)
	}

	if (events.length === 0) {
		return { peak: 0, atMs: null };
	}

	// Sort events:
	// 1. By time ascending.
	// 2. If times are equal, departure (-1) comes before arrival (+1) because sessions occupy [startMs, endMs)
	//    meaning a session ending at T does not overlap a session starting at T.
	events.sort((a, b) => {
		if (a.time !== b.time) {
			return a.time - b.time;
		}
		return a.type - b.type; // -1 comes before +1
	});

	let current = 0;
	let peak = 0;
	let atMs = null;

	for (let i = 0; i < events.length; i++) {
		const ev = events[i];
		current += ev.type;
		if (current > peak) {
			peak = current;
			atMs = ev.time;
		}
	}

	return { peak, atMs };
}

module.exports = { peakConcurrentSessions };
