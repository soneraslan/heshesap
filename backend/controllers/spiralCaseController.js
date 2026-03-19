/**
 * Türbin Salyangoz (Spiral Case) Hesap Kontrolcüsü
 * Kaynak: Hidayet Başeşme — HES Tesisleri (2003), s.302–308, Eşitlik 94–98a
 * Trigonometrik integral metodu ile dairesel kesit hesabı
 */
const calcSpiralCase = (req, res, next) => {
  try {
    const {
      turbineType    = 'francis',
      flowRate,
      netHead,
      runnerDiameter,
      gateHeight,
      spiralAngle    = 345,
      inletVelocity,
      guidevaneCount = 16,
      sections       = 8,
      material       = 'steel',
    } = req.body;

    const Q   = parseFloat(flowRate);
    const H   = parseFloat(netHead);
    const D1  = parseFloat(runnerDiameter);
    const b0  = gateHeight ? parseFloat(gateHeight) : null;
    const theta_max = parseFloat(spiralAngle);
    const Z0  = parseInt(guidevaneCount);
    const n_sec = parseInt(sections);
    const g   = 9.81;

    // Başeşme s.302 — Giriş hızı formülü: C₀ = 0,9 × √He
    const C0_formula = 0.9 * Math.sqrt(H);
    const C0_max     = material === 'concrete' ? 7.0 : 12.0;
    const C0         = inletVelocity
      ? Math.min(parseFloat(inletVelocity), C0_max)
      : Math.min(C0_formula, C0_max);
    const velocity_ok = C0 <= C0_max;

    // Giriş kesiti — süreklilik: F₀ = Q / C₀
    const F0 = Q / C0;
    const r0 = Math.sqrt(F0 / Math.PI);
    const D0 = 2 * r0;

    // Salyangoz iç yarıçapı — hız çemberi dış çapı
    const r4 = (D1 / 2) * 1.10;
    const r5_max = r4 + 2 * r0;
    const D_outer_max = 2 * r5_max;
    const W_spiral = D_outer_max + 0.2;

    // Yönlendirici kanat açısı (ampirik)
    const alpha_guide = H <= 50 ? 30 : H <= 150 ? 22 : 18;

    // Her θ açısında kesit hesabı (Başeşme Eşitlik 94)
    const sectionTable = [];
    for (let i = 1; i <= n_sec; i++) {
      const theta_i = (theta_max / n_sec) * i;
      const Q_theta = Q * (theta_i / 360);
      const F_theta = Q_theta / C0;
      const r_cross = Math.sqrt(F_theta / Math.PI);
      const r5_i   = r4 + r_cross;
      sectionTable.push({
        section:   i,
        angle_deg: +theta_i.toFixed(1),
        Q_rem:     +Q_theta.toFixed(4),
        area:      +F_theta.toFixed(5),
        r_section: +r_cross.toFixed(4),
        D_section: +((r_cross * 2) * 1000).toFixed(0),
        r5:        +r5_i.toFixed(4),
        D_total:   +((r5_i * 2) * 1000).toFixed(0),
      });
    }

    // Yönlendirici kanat aralık genişliği (Başeşme s.285)
    const C1_guide = 0.9 * Math.sqrt(H);
    const a0 = b0 ? Q / (Z0 * C1_guide * b0) : null;

    // Ağırlık tahmini
    const G_approx = material === 'steel'
      ? +(0.30 * Q * Math.sqrt(H)).toFixed(1)
      : +(0.15 * Q * Math.sqrt(H)).toFixed(1);

    res.json({
      success:   true,
      module:    'spiralCase',
      reference: 'Başeşme (2003) s.302–308, Eşitlik 94–98a',
      inputs:    req.body,
      results: {
        inletVelocity:    { value: +C0.toFixed(3),                      unit: 'm/s',  label: 'Salyangoz Giriş Hızı C₀ (0,9·√H)', ok: velocity_ok },
        velocityLimit:    { value: C0_max,                              unit: 'm/s',  label: 'İzin Verilen Maks. Giriş Hızı' },
        formulaC0:        { value: +C0_formula.toFixed(3),              unit: 'm/s',  label: 'Formül Değeri C₀ = 0,9·√H' },
        inletArea:        { value: +F0.toFixed(5),                      unit: 'm²',   label: 'Giriş Kesiti F₀ = Q/C₀' },
        inletDiameter:    { value: +(D0 * 1000).toFixed(0),             unit: 'mm',   label: 'Salyangoz Giriş Çapı D₀ (= Cebri Boru Çapı)' },
        innerRadius:      { value: +(r4 * 1000).toFixed(0),             unit: 'mm',   label: 'Salyangoz İç Yarıçapı r₄ (1,10 × D₁/2)' },
        outerDiameterMax: { value: +(D_outer_max * 1000).toFixed(0),    unit: 'mm',   label: 'Maks. Dış Çap D₅ (giriş kesitinde)' },
        spiralWidth:      { value: +(W_spiral * 1000).toFixed(0),       unit: 'mm',   label: 'Tahmini Salyangoz Genişliği' },
        guideVaneAngle:   { value: alpha_guide,                         unit: '°',    label: 'Yönlendirici Kanat Açısı α (ampirik)' },
        penstockDiameter: { value: +(D0 * 1000).toFixed(0),             unit: 'mm',   label: 'Önerilen Cebri Boru Çapı (= D₀)' },
        estimatedWeight:  { value: G_approx,                            unit: 'ton',  label: 'Tahmini Salyangoz Ağırlığı (ampirik)' },
        ...(a0 !== null && {
          guideVaneGap:   { value: +(a0 * 1000).toFixed(1),             unit: 'mm',   label: 'Yönlendirici Kanat Aralık Genişliği a₀' }
        }),
      },
      sectionTable,
      warnings: [
        !velocity_ok && `Giriş hızı C₀=${C0.toFixed(2)} m/s izin verilen ${C0_max} m/s sınırını aşıyor!`,
        material === 'concrete' && C0 > 7.0 && 'Beton salyangozda C₀ ≤ 7,0 m/s olmalıdır.',
        spiralAngle < 300 && 'Sarım açısı 300° altında — standart 330–360° dir.',
      ].filter(Boolean)
    });
  } catch (err) { next(err); }
};
module.exports = { calcSpiralCase };
