const assert = require('assert');
const {
  SENSOR,
  HALF_WIDTH_NORM,
  HALF_HEIGHT_NORM,
  applyDivisionModel,
  computeTVDistortion,
  solveKForTV,
} = require('./distortion-math.js');

// --- SENSOR constants ---
assert.strictEqual(SENSOR.widthPx, 2448, 'widthPx');
assert.strictEqual(SENSOR.heightPx, 2048, 'heightPx');
assert.ok(Math.abs(SENSOR.aspectRatio - 1.1953125) < 1e-12, 'aspectRatio');
assert.ok(Math.abs(HALF_HEIGHT_NORM - 1) < 1e-12, 'HALF_HEIGHT_NORM normalized to 1');
assert.ok(Math.abs(HALF_WIDTH_NORM - 1.1953125) < 1e-12, 'HALF_WIDTH_NORM');

// --- applyDivisionModel ---
assert.ok(Math.abs(applyDivisionModel(0, 1.234) - 1.234) < 1e-12, 'k=0 is identity');
assert.ok(Math.abs(applyDivisionModel(0.1, 1) - 1 / 1.1) < 1e-12, 'k=0.1, ru=1');

// --- computeTVDistortion ---
assert.ok(Math.abs(computeTVDistortion(0, HALF_WIDTH_NORM, HALF_HEIGHT_NORM)) < 1e-9, 'k=0 => Dt=0');
assert.ok(computeTVDistortion(0.1, HALF_WIDTH_NORM, HALF_HEIGHT_NORM) < 0, 'k>0 => barrel => Dt<0');
assert.ok(computeTVDistortion(-0.1, HALF_WIDTH_NORM, HALF_HEIGHT_NORM) > 0, 'k<0 => pincushion => Dt>0');

// --- solveKForTV round-trip precision (spec: 2 decimal places) ---
[-10, -9.99, -5.27, -1, 0, 1, 3.27, 5.14, 8.73, 9.99, 10].forEach(function (targetDt) {
  const k = solveKForTV(targetDt, HALF_WIDTH_NORM, HALF_HEIGHT_NORM);
  const dtCheck = computeTVDistortion(k, HALF_WIDTH_NORM, HALF_HEIGHT_NORM);
  assert.ok(
    Math.abs(dtCheck - targetDt) < 0.01,
    'round-trip for targetDt=' + targetDt + ' got dtCheck=' + dtCheck
  );
});

// --- out-of-range target should throw, not silently return garbage ---
assert.throws(function () {
  solveKForTV(500, HALF_WIDTH_NORM, HALF_HEIGHT_NORM);
}, /outside solvable range/);

console.log('All distortion-math tests passed.');
