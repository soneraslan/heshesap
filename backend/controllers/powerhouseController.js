/**
 * Santral Binası Boyutlandırma & Köprü Vinci Kontrolcüsü
 * Kaynak: Başeşme (2003) Bölüm V, s.133–152, Şekil 79–98; DIN Kren Çizelgesi
 */

// DIN Standardı 4 motorlu kren boyutları (Başeşme Şekil 98)
const CRANE_DIN = [
  { P: 40,  h1: 640,  h2: 1050 },
  { P: 50,  h1: 705,  h2: 1150 },
  { P: 63,  h1: 760,  h2: 1230 },
  { P: 80,  h1: 820,  h2: 1340 },
  { P: 100, h1: 905,  h2: 1470 },
  { P: 125, h1: 980,  h2: 1600 },
  { P: 160, h1: 1080, h2: 1750 },
  { P: 200, h1: 1200, h2: 1950 },
  { P: 250, h1: 1340, h2: 2200 },
];
function getCrane(cap) {
  for (const r of CRANE_DIN) if (cap <= r.P) return r;
  return CRANE_DIN[CRANE_DIN.length - 1];
}

const calcPowerhouse = (req, res, next) => {
  try {
    const {
      turbineType = 'francis',
      unitCount   = 1,
      runnerDiameter,
      generatorDiameter,
      generatorPower,
      generatorRPM,
      draftTubeLength,
      spiralCaseWidth,
      turbineRunnerWeightInput,
      generatorRotorWeightInput,
    } = req.body;

    const D1  = parseFloat(runnerDiameter);
    const N_u = parseInt(unitCount);
    const S_n = generatorPower ? parseFloat(generatorPower) : null;
    const n   = generatorRPM   ? parseFloat(generatorRPM)   : null;
    const L_dt = draftTubeLength ? parseFloat(draftTubeLength) : D1 * 4.5;
    const W_sc = spiralCaseWidth ? parseFloat(spiralCaseWidth) / 1000 : D1 * 2.5;

    // Generatör yuvası çapı (Başeşme Şekil 92)
    const D_G = generatorDiameter
      ? parseFloat(generatorDiameter) / 1000
      : D1 * 1.10 * 1.15;

    // Santral boyutları (Başeşme Şekil 84–92)
    const C_gal   = 1.5;                           // galeri min 1,50 m
    const V_vana  = Math.max(1.5, D1 * 0.8);       // kelebek vana galerisi
    const b_kum   = 7.0;                           // kumanda odası 6-8 m
    const t_wall  = 0.40;                          // duvar kalınlığı

    const B_sc  = W_sc + b_kum + V_vana + C_gal + t_wall * 2;
    const B_gen = D_G  + 2 * (C_gal + t_wall);
    const B_unit = Math.max(B_sc, B_gen);
    const L_unit = D_G + 1.5;
    const L_total = L_unit * N_u + L_unit + 12.0; // ünite + montaj + idari

    // Ağırlıklar (Başeşme Şekil 93 ampirik)
    const coeff = { francis: 7.5, kaplan: 5.0, pelton: 4.5 };
    const expn  = { francis: 2.8, kaplan: 2.6, pelton: 2.4 };
    const G_runner = turbineRunnerWeightInput
      ? parseFloat(turbineRunnerWeightInput)
      : +((coeff[turbineType] || 7.5) * Math.pow(D1, expn[turbineType] || 2.8)).toFixed(1);

    const G_gen_rotor = generatorRotorWeightInput
      ? parseFloat(generatorRotorWeightInput)
      : (S_n && n ? +(0.40 * Math.pow(S_n/1000, 0.72) / Math.pow(n/100, 0.30)).toFixed(1) : null);
    const G_gen_stator = (S_n && n)
      ? +(0.55 * Math.pow(S_n/1000, 0.75) / Math.pow(n/100, 0.25)).toFixed(1)
      : null;

    const heaviest = Math.max(G_runner, G_gen_rotor || 0);
    const crane_cap_needed = Math.ceil(heaviest * 1.2 / 5) * 5;
    const crane = getCrane(crane_cap_needed);
    const H_kren = crane.h2 / 1000 + D_G + 0.5;
    const H_hall = H_kren + crane.h1 / 1000 + 0.8;

    res.json({
      success:   true,
      module:    'powerhouse',
      reference: 'Başeşme (2003) Bölüm V, s.133–152, Şekil 79–98; DIN Kren',
      inputs:    req.body,
      results: {
        unitWidth:           { value: +B_unit.toFixed(2),       unit: 'm',   label: 'Ünite Bloku Genişliği (enine)' },
        unitSpacing:         { value: +L_unit.toFixed(2),       unit: 'm',   label: 'Ünite Merkez Arası Mesafe (boyuna)' },
        totalLength:         { value: +L_total.toFixed(2),      unit: 'm',   label: 'Toplam Santral Binası Boyu' },
        generatorPitDiam:    { value: +(D_G*1000).toFixed(0),   unit: 'mm',  label: 'Generatör Yuvası Çapı D_G' },
        galleryWidth:        { value: +(C_gal*1000).toFixed(0), unit: 'mm',  label: 'Galeri Genişliği C (min 1,50 m)' },
        valveGalleryWidth:   { value: +(V_vana*1000).toFixed(0),unit: 'mm',  label: 'Kelebek Vana Galerisi V' },
        controlRoomWidth:    { value: +(b_kum*1000).toFixed(0), unit: 'mm',  label: 'Kumanda & Kablo Odası b (6–8 m)' },
        totalHallHeight:     { value: +H_hall.toFixed(2),       unit: 'm',   label: 'Toplam Generatör Salonu Yüksekliği' },
        craneh1:             { value: crane.h1,                 unit: 'mm',  label: 'Kren h₁ — Ray ile Çatı Kirişi (DIN)' },
        craneh2:             { value: crane.h2,                 unit: 'mm',  label: 'Kren h₂ — Ray ile Kanca Merkezi (DIN)' },
        craneCapacity:       { value: crane.P,                  unit: 'ton', label: 'Seçilen Kren Kapasitesi P (DIN)', ok: crane.P >= crane_cap_needed },
        turbineRunnerWeight: { value: G_runner,                 unit: 'ton', label: `Türbin Rotoru Ağırlığı (${turbineType}, ampirik)` },
        ...(G_gen_rotor !== null && {
          generatorRotorWeight: { value: G_gen_rotor,           unit: 'ton', label: 'Generatör Rotoru Ağırlığı (ampirik)' }
        }),
        ...(G_gen_stator !== null && {
          generatorStatorWeight:{ value: G_gen_stator,          unit: 'ton', label: 'Generatör Statoru Ağırlığı (ampirik)' }
        }),
        heaviestLoad:        { value: +heaviest.toFixed(1),     unit: 'ton', label: 'En Ağır Kaldırma Yükü' },
      },
      warnings: [
        crane_cap_needed > 250 && 'Kren kapasitesi 250 t üzerinde — özel tasarım gerekir.',
        B_unit > 30 && 'Ünite genişliği 30 m üzerinde — yeraltı santral değerlendirin.',
      ].filter(Boolean)
    });
  } catch (err) { next(err); }
};
module.exports = { calcPowerhouse };
