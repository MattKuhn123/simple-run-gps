// Distance math and GPS noise filtering. Works in the browser (window.RunMath) and Node (module.exports).
(function (root) {
  const METERS_PER_MILE = 1609.344;
  const MAX_ACCURACY_M = 25;   // ignore fixes worse than this
  const MIN_MOVE_M = 10;       // ignore jitter smaller than this
  const MAX_SPEED_MPS = 10;    // ~2:41 /mi; anything faster is a GPS jump

  function haversine(a, b) {
    const R = 6371008.8, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
    const h = Math.sin(dLat / 2) ** 2 +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  // Decide whether a new fix p adds distance from the last accepted point.
  // Returns { ok, meters, anchor } where anchor is the point to measure the next fix from.
  function accept(last, p) {
    if (!(p.acc <= MAX_ACCURACY_M)) return { ok: false, meters: 0, anchor: last };
    if (!last) return { ok: false, meters: 0, anchor: p };
    const d = haversine(last, p);
    const minMove = Math.max(MIN_MOVE_M, (p.acc + last.acc) / 3);
    if (d < minMove) return { ok: false, meters: 0, anchor: last }; // keep anchor so slow progress still adds up
    const dt = (p.t - last.t) / 1000;
    if (dt > 0 && d / dt > MAX_SPEED_MPS) return { ok: false, meters: 0, anchor: p }; // jump: resync, don't count
    return { ok: true, meters: d, anchor: p };
  }

  function fmtDuration(ms) {
    let sec = Math.floor(ms / 1000);
    const h = Math.floor(sec / 3600); sec -= h * 3600;
    const m = Math.floor(sec / 60), s = sec - m * 60;
    const ss = String(s).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  }

  const api = { METERS_PER_MILE, MAX_ACCURACY_M, MIN_MOVE_M, MAX_SPEED_MPS, haversine, accept, fmtDuration };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RunMath = api;
})(this);
