(function (global) {
  'use strict';

  var SENSOR = {
    widthPx: 2448,
    heightPx: 2048,
    pixelSizeMm: 0.00345,
    aspectRatio: 2448 / 2048,
  };

  // Нормированные полу-габариты кадра: половина высоты = 1, половина
  // ширины = aspect ratio. В этих единицах r = sqrt(x^2 + y^2).
  var HALF_HEIGHT_NORM = 1;
  var HALF_WIDTH_NORM = SENSOR.aspectRatio;

  // Однопараметрическая division model: r_d = r_u / (1 + k * r_u^2)
  function applyDivisionModel(k, ru) {
    return ru / (1 + k * ru * ru);
  }

  // Δh для формулы ТВ-дисторсии: разница по вертикали между положением
  // точки номинально прямой горизонтальной линии верхней границы кадра
  // на пересечении с центральной осью (x=0, y=halfHeight) и в углу
  // кадра (x=halfWidth, y=halfHeight).
  function computeDeltaH(k, halfWidth, halfHeight) {
    var ruCenter = halfHeight;
    var yCenter = applyDivisionModel(k, ruCenter); // чисто вертикальное смещение

    var ruCorner = Math.sqrt(halfWidth * halfWidth + halfHeight * halfHeight);
    var rdCorner = applyDivisionModel(k, ruCorner);
    var yCorner = halfHeight * (rdCorner / ruCorner); // y-компонента масштабируется как и радиус

    return yCorner - yCenter;
  }

  // Dt[%] = (Δh / (2h)) * 100  (ISO 17850 / RIAA TV-distortion convention)
  function computeTVDistortion(k, halfWidth, halfHeight) {
    var deltaH = computeDeltaH(k, halfWidth, halfHeight);
    return (deltaH / (2 * halfHeight)) * 100;
  }

  // Dt(k) монотонно убывает по k на диапазоне [-0.35, 0.5] для геометрии
  // сенсора JAI (проверено вручную для целевого диапазона ±10%).
  // Бисекция до допуска tol (по умолчанию 1e-6) — с запасом на порядок
  // точнее требуемых 2 знаков после запятой у самого Dt.
  function solveKForTV(targetDt, halfWidth, halfHeight, tol) {
    if (tol === undefined) tol = 1e-6;
    var kLow = -0.35;
    var kHigh = 0.5;
    var dtLow = computeTVDistortion(kLow, halfWidth, halfHeight);
    var dtHigh = computeTVDistortion(kHigh, halfWidth, halfHeight);

    if (!(dtLow >= targetDt && targetDt >= dtHigh)) {
      throw new Error(
        'targetDt ' + targetDt + '% is outside solvable range [' +
        dtHigh.toFixed(2) + ', ' + dtLow.toFixed(2) + ']'
      );
    }

    var k = (kLow + kHigh) / 2;
    for (var i = 0; i < 100; i++) {
      var dt = computeTVDistortion(k, halfWidth, halfHeight);
      if (Math.abs(dt - targetDt) < tol) break;
      if (dt > targetDt) {
        kLow = k;
      } else {
        kHigh = k;
      }
      k = (kLow + kHigh) / 2;
    }
    return k;
  }

  var api = {
    SENSOR: SENSOR,
    HALF_HEIGHT_NORM: HALF_HEIGHT_NORM,
    HALF_WIDTH_NORM: HALF_WIDTH_NORM,
    applyDivisionModel: applyDivisionModel,
    computeDeltaH: computeDeltaH,
    computeTVDistortion: computeTVDistortion,
    solveKForTV: solveKForTV,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.DistortionMath = api;
  }
})(typeof window !== 'undefined' ? window : this);
