/* eslint-disable strict */
"use strict";

// Counting free and total spots per parking level.
// Input: array of spot objects { id, level, occupied }
//   - level: non‑empty string or finite number (will be normalised with String)
//   - occupied: boolean (true = occupied, false = free)
// Returns an array of { level, total, free } sorted by level ascending.

function levelFreeCounts(spots) {
	if (!Array.isArray(spots)) return [];
	const map = Object.create(null);
	for (const s of spots) {
		if (s == null || typeof s !== "object") continue;
		// Validate occupied flag
		if (typeof s.occupied !== "boolean") continue;
		// Validate and normalise level
		let lvl = s.level;
		if (typeof lvl === "number") {
			if (!Number.isFinite(lvl)) continue;
			lvl = String(lvl);
		} else if (typeof lvl === "string") {
			lvl = lvl.trim();
			if (!lvl) continue;
		} else {
			continue;
		}
		if (!Object.prototype.hasOwnProperty.call(map, lvl)) {
			map[lvl] = { level: lvl, total: 0, free: 0 };
		}
		const rec = map[lvl];
		rec.total += 1;
		if (!s.occupied) rec.free += 1;
	}
	const rows = Object.values(map);
	// Sort: numeric levels first by numeric value, otherwise lexical.
	rows.sort((a, b) => {
		const an = Number(a.level);
		const bn = Number(b.level);
		const aNum = Number.isFinite(an);
		const bNum = Number.isFinite(bn);
		if (aNum && bNum) return an - bn;
		if (aNum) return -1;
		if (bNum) return 1;
		return a.level < b.level ? -1 : a.level > b.level ? 1 : 0;
	});
	return rows;
}

// Return the level (string) that has the most free spots.
// Ties are resolved by the same ascending order as levelFreeCounts.
function mostFreeLevel(rows) {
	if (!Array.isArray(rows) || rows.length === 0) return null;
	let best = rows[0];
	for (let i = 1; i < rows.length; i++) {
		const cur = rows[i];
		if (cur.free > best.free) {
			best = cur;
		} else if (cur.free === best.free) {
			// Resolve tie by ascending level order
			const an = Number(cur.level);
			const bn = Number(best.level);
			const aNum = Number.isFinite(an);
			const bNum = Number.isFinite(bn);
			if (aNum && bNum) {
				if (an < bn) best = cur;
			} else if (aNum) {
				best = cur;
			} else if (!bNum && cur.level < best.level) {
				best = cur;
			}
		}
	}
	return best.level;
}

module.exports = { levelFreeCounts, mostFreeLevel };
