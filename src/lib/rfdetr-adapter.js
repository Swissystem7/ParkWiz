// ParkWiz — RF-DETR-S detection adapter.
//
// RF-DETR-S (and detectors like it) report corner boxes [x1, y1, x2, y2]
// with a class label or numeric class id per box, while the parking-spot
// model in src/lib/vision-occupancy.js consumes normalized boxes
// {x, y, w, h, cls, score} in 0..1 coordinates. This module is the thin
// translation layer between the two: it loads no model, downloads no
// weights, touches no DOM and makes no network call — the caller hands it
// whatever a detector produced and gets back boxes the tracker understands,
// in exactly the shape normalizeDetections returns there.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizRfDetrAdapter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // Same vehicle set as vision-occupancy.js: only these classes can occupy
  // a bay. A pedestrian or bicycle crossing the aisle must not fill a spot.
  const VEHICLE_CLASSES = Object.freeze(['car', 'truck', 'bus', 'motorcycle']);
  const DEFAULT_MIN_SCORE = 0.4;

  function clamp01(n) {
    const v = Number(n);
    return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
  }

  // Numeric class ids mean nothing without a map, so an unmapped id fails
  // closed (the detection is dropped) instead of guessing a class name.
  function mapClassId(id, classMap) {
    if (!classMap) return null;
    if (Array.isArray(classMap)) {
      const v = classMap[id];
      return typeof v === 'string' && v ? v : null;
    }
    if (typeof classMap === 'object') {
      const v = classMap[id] != null ? classMap[id] : classMap[String(id)];
      return typeof v === 'string' && v ? v : null;
    }
    return null;
  }

  function resolveClass(raw, classMap) {
    if (raw == null) return '';
    if (typeof raw === 'number') {
      if (!Number.isFinite(raw)) return '';
      const mapped = mapClassId(raw, classMap);
      return mapped ? mapped.trim().toLowerCase() : '';
    }
    const s = String(raw).trim();
    if (!s) return '';
    if (/^-?\d+$/.test(s)) {
      const mapped = mapClassId(Number(s), classMap);
      if (mapped) return mapped.trim().toLowerCase();
    }
    return s.toLowerCase();
  }

  // A box is either [x1, y1, x2, y2] or {xmin, ymin, xmax, ymax} (the x1/y1
  // key spellings are accepted too). Anything else is malformed.
  function parseBox(box) {
    if (Array.isArray(box)) {
      if (box.length < 4) return null;
      const v = [Number(box[0]), Number(box[1]), Number(box[2]), Number(box[3])];
      return v.every(Number.isFinite) ? v : null;
    }
    if (box && typeof box === 'object') {
      const x1 = box.xmin != null ? box.xmin : box.x1;
      const y1 = box.ymin != null ? box.ymin : box.y1;
      const x2 = box.xmax != null ? box.xmax : box.x2;
      const y2 = box.ymax != null ? box.ymax : box.y2;
      const v = [Number(x1), Number(y1), Number(x2), Number(y2)];
      return v.every(Number.isFinite) ? v : null;
    }
    return null;
  }

  // Corners -> {x, y, w, h} clamped to the frame. Dividing by the frame
  // size happens only when the caller supplies it, so already-normalized
  // boxes pass through untouched. Inverted or empty boxes return null.
  function toNormalizedBox(rawBox, fw, fh) {
    const parsed = parseBox(rawBox);
    if (!parsed) return null;
    const cx1 = clamp01(parsed[0] / fw);
    const cy1 = clamp01(parsed[1] / fh);
    const cx2 = clamp01(parsed[2] / fw);
    const cy2 = clamp01(parsed[3] / fh);
    const w = cx2 - cx1;
    const h = cy2 - cy1;
    if (w <= 0 || h <= 0) return null;
    return { x: cx1, y: cy1, w, h };
  }

  // Accepts the two RF-DETR-S style output shapes:
  //   [{label|class|class_id, score|confidence, box}, ...]
  //   {boxes, scores, labels} with parallel arrays
  // and returns vision-occupancy boxes. Malformed entries are skipped;
  // input that is neither shape returns [].
  function normalizeRfDetrOutput(output, opts) {
    const o = opts || {};
    const minScore = o.minScore != null && Number.isFinite(Number(o.minScore))
      ? Number(o.minScore)
      : DEFAULT_MIN_SCORE;
    const fw = Number(o.frameWidth) > 0 ? Number(o.frameWidth) : 1;
    const fh = Number(o.frameHeight) > 0 ? Number(o.frameHeight) : 1;
    const allowed = new Set(VEHICLE_CLASSES);
    let entries;
    if (Array.isArray(output)) {
      entries = output.map((e) => {
        if (!e || typeof e !== 'object') return null;
        return {
          label: e.label != null ? e.label : (e.class != null ? e.class : (e.class_id != null ? e.class_id : (e.cls != null ? e.cls : e.name))),
          score: e.score != null ? e.score : e.confidence,
          box: e.box != null ? e.box : (e.xmin != null || e.x1 != null ? e : undefined),
        };
      });
    } else if (output && typeof output === 'object' && Array.isArray(output.boxes)) {
      const scores = Array.isArray(output.scores) ? output.scores : [];
      const labels = Array.isArray(output.labels) ? output.labels : (Array.isArray(output.classes) ? output.classes : []);
      entries = output.boxes.map((box, i) => ({ label: labels[i], score: scores[i], box }));
    } else {
      return [];
    }
    const out = [];
    for (const entry of entries) {
      if (!entry) continue;
      const cls = resolveClass(entry.label, o.classMap);
      if (!allowed.has(cls)) continue;
      const score = Number.isFinite(Number(entry.score)) ? Number(entry.score) : 0;
      if (score < minScore) continue;
      const box = toNormalizedBox(entry.box, fw, fh);
      if (!box) continue;
      out.push({ x: box.x, y: box.y, w: box.w, h: box.h, cls, score });
    }
    return out;
  }

  // Wraps any detector with an async detect(frame) method. detectSpots
  // normalizes its output and, when given a tracker from
  // vision-occupancy's createTracker, feeds the boxes to tracker.update
  // and returns its snapshot; without a tracker it returns the boxes.
  // Detector failures come back as {ok: false, error}, never thrown.
  function createDetectorAdapter(detector, opts) {
    const o = opts || {};
    async function detectSpots(frame, tracker) {
      try {
        if (!detector || typeof detector.detect !== 'function') {
          throw new TypeError('detector.detect is not a function');
        }
        const raw = await detector.detect(frame);
        const boxes = normalizeRfDetrOutput(raw, o);
        if (tracker && typeof tracker.update === 'function') return tracker.update(boxes);
        return boxes;
      } catch (err) {
        return { ok: false, error: err };
      }
    }
    return { detectSpots };
  }

  return { VEHICLE_CLASSES, DEFAULT_MIN_SCORE, normalizeRfDetrOutput, createDetectorAdapter };
});
