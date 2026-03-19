/**
 * Su Alma Yapısı & Izgara Kayıp Hesap Kontrolcüsü
 * Kaynak: Başeşme (2003) Bölüm VI Madde 2, s.155–165
 * Kirschmer formülü: ΔHr = φ × (t/b)^1.33 × V²/2g × sinα
 * Şekil 105a-b: Izgara demiri profilleri ve φ katsayıları
 */
const PHI = {
  sharp_edge:  2.42,
  rectangular: 1.83,
  round_front: 1.67,
  round_both:  1.02,
  round_back:  0.76,
  streamlined: 0.72,
  circular:    1.79,
};
const INLET_XI = {
  bell_mouth:  0.04,
  rounded:     0.10,
  sharp_edge:  0.50,
  projecting:  0.80,
};

const calcIntake = (req, res, next) => {
  try {
    const {
      flowRate,
      headwater,
      tailwater,
      screenBarThickness,
      screenBarSpacing,
      screenAngle    = 75,
      screenVelocity,
      screenProfile  = 'rectangular',
      screenWidth,
      screenHeight,
      inletType      = 'rounded',
      penstock_D,
      numUnits       = 1,
    } = req.body;

    const Q         = parseFloat(flowRate);
    const H_u       = parseFloat(headwater);
    const H_a       = parseFloat(tailwater);
    const t         = parseFloat(screenBarThickness);
    const b         = parseFloat(screenBarSpacing);
    const alpha_rad = parseFloat(screenAngle) * Math.PI / 180;
    const N_u       = parseInt(numUnits);
    const g         = 9.81;

    const H_brut = H_u - H_a;

    // Izgara hızı
    let V;
    if (screenVelocity) {
      V = parseFloat(screenVelocity);
    } else if (screenWidth && screenHeight) {
      const A_net = parseFloat(screenWidth) * parseFloat(screenHeight) * b / (t + b);
      V = Q / A_net;
    } else {
      V = 1.0;
    }

    // Kirschmer formülü (Başeşme s.159)
    const phi   = PHI[screenProfile] || PHI.rectangular;
    const V2_2g = V * V / (2 * g);
    const dH_kirschmer = phi * Math.pow(t / b, 1.33) * V2_2g * Math.sin(alpha_rad);

    // Basitleştirilmiş formül — Kr = 0,25 (Başeşme s.159)
    const dH_simple = 0.25 * V2_2g;

    // Izgara yükleri (Başeşme Şekil 104)
    let F_partial = null, F_full = null;
    if (screenWidth && screenHeight) {
      const A_sc = parseFloat(screenWidth) * parseFloat(screenHeight);
      const rho  = 1000;
      F_partial = +(rho * g * A_sc * dH_kirschmer / 1000).toFixed(1);
      F_full    = +(rho * g * A_sc * H_brut / 1000).toFixed(1);
    }

    // Giriş ağzı kayıpları (Başeşme s.163)
    let V_ps = null, dH_inlet = null;
    if (penstock_D) {
      const A_ps = Math.PI * Math.pow(parseFloat(penstock_D), 2) / 4;
      V_ps = Q / (A_ps * N_u);
      dH_inlet = (INLET_XI[inletType] || 0.10) * V_ps * V_ps / (2 * g);
    }

    const dH_total = dH_kirschmer + (dH_inlet || 0);
    const loss_pct = +(dH_total / H_brut * 100).toFixed(2);
    const vel_ok   = V <= 1.0;

    res.json({
      success:   true,
      module:    'intake',
      reference: 'Başeşme (2003) Bölüm VI Madde 2, s.155–165 — Kirschmer',
      inputs:    req.body,
      results: {
        grossHead:          { value: +H_brut.toFixed(2),               unit: 'm',   label: 'Brüt Hidrolik Düşü H_brüt' },
        barRatio:           { value: +(t/b).toFixed(3),                unit: '',    label: 'Izgara t/b Oranı' },
        openAreaPct:        { value: +(b/(t+b)*100).toFixed(1),        unit: '%',   label: 'Açık Alan Oranı b/(t+b)' },
        screenVelocity:     { value: +V.toFixed(3),                    unit: 'm/s', label: 'Izgara Önü Hızı V (≤ 1,0 m/s)', ok: vel_ok },
        kirschmerPhi:       { value: phi,                              unit: '',    label: `Kirschmer φ (${screenProfile})` },
        screenLossKirschmer:{ value: +(dH_kirschmer*100).toFixed(2),  unit: 'cm',  label: 'Izgara Kaybı ΔHr (Kirschmer)', ok: dH_kirschmer <= 0.05 },
        screenLossSimple:   { value: +(dH_simple*100).toFixed(2),     unit: 'cm',  label: 'Izgara Kaybı ΔHr (Kr=0,25, basit)' },
        screenLossLimit:    { value: 5,                                unit: 'cm',  label: 'Önerilen Maks. Izgara Kaybı (3–5 cm)', ok: dH_kirschmer <= 0.05 },
        ...(F_partial !== null && {
          screenLoadPartial:{ value: F_partial,                        unit: 'kN',  label: 'Kısmi Tıkanma Izgara Yükü (Şekil 104a)' },
          screenLoadFull:   { value: F_full,                          unit: 'kN',  label: 'Tam Tıkanma Izgara Yükü (Şekil 104b)' },
        }),
        ...(V_ps !== null && {
          penstockVelocity: { value: +V_ps.toFixed(3),                 unit: 'm/s', label: 'Cebri Boru Hızı' },
          inletLoss:        { value: +(dH_inlet*100).toFixed(2),       unit: 'cm',  label: `Giriş Ağzı Kaybı (ξ=${INLET_XI[inletType]}, ${inletType})` },
        }),
        totalLoss:          { value: +(dH_total*100).toFixed(2),       unit: 'cm',  label: 'Toplam Giriş Yapısı Kaybı' },
        lossPct:            { value: loss_pct,                         unit: '%',   label: 'Kayıp / Brüt Düşü Oranı', ok: loss_pct < 1.0 },
      },
      warnings: [
        dH_kirschmer > 0.05 && `Izgara kaybı ${(dH_kirschmer*100).toFixed(1)} cm — önerilen maks. 5 cm aşıldı.`,
        !vel_ok && `Izgara hızı ${V.toFixed(2)} m/s > 1,0 m/s — ızgara boyutunu büyütün.`,
        loss_pct > 1.0 && `Toplam kayıp brüt düşünün %${loss_pct} — çok yüksek.`,
      ].filter(Boolean)
    });
  } catch (err) { next(err); }
};
module.exports = { calcIntake };
