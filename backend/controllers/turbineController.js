/**
 * Türbin Hesap Kontrolcüsü
 * Kaynak: Handbook of Turbomachinery - Logan & Roy (Marcel Dekker, 2003)
 *         Chapter 15 - Hydraulic Turbines, V. Dakshina Murty
 *         Brown & Whippen yöntemi (Francis/Kaplan geometri)
 * Standart: IEC 60193
 */

// ── Yardımcı: doğrusal interpolasyon ─────────────────────
function interp(x, x0, x1, y0, y1) {
  return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
}

// ── Kitap Tablo 2: Boyutlu özgül hız aralıkları ──────────
const NS_RANGES = {
  pelton:  { min: 0.03,  max: 0.30,  dimMin: 4,   dimMax: 30  },
  francis: { min: 0.30,  max: 2.00,  dimMin: 51,  dimMax: 255 },
  kaplan:  { min: 2.00,  max: 5.00,  dimMin: 255, dimMax: 860 }
};

// ── Kitap Tablo 4: Kritik kavitasyon katsayıları (σ_c) ───
// Francis: Ns = [20,40,60,80,100] → σc = [0.025,0.10,0.23,0.40,0.64]
// Kaplan:  Ns = [100,150,200]    → σc = [0.43, 0.73, 1.5]
function getSigmaCritical(turbineType, Ns_dim) {
  if (turbineType === 'francis') {
    const xs = [20,  40,   60,   80,   100];
    const ys = [0.025,0.10, 0.23, 0.40, 0.64];
    if (Ns_dim <= xs[0]) return ys[0];
    if (Ns_dim >= xs[xs.length-1]) return ys[ys.length-1];
    for (let i = 0; i < xs.length-1; i++) {
      if (Ns_dim >= xs[i] && Ns_dim <= xs[i+1])
        return interp(Ns_dim, xs[i], xs[i+1], ys[i], ys[i+1]);
    }
  }
  if (turbineType === 'kaplan') {
    const xs = [100, 150, 200];
    const ys = [0.43, 0.73, 1.5];
    if (Ns_dim <= xs[0]) return ys[0];
    if (Ns_dim >= xs[xs.length-1]) return ys[ys.length-1];
    for (let i = 0; i < xs.length-1; i++) {
      if (Ns_dim >= xs[i] && Ns_dim <= xs[i+1])
        return interp(Ns_dim, xs[i], xs[i+1], ys[i], ys[i+1]);
    }
  }
  return null;
}

// ── Kitap: hız katsayısı c (Francis giriş hızı) ──────────
// c: Ns 25→85 arası 0.8→0.6 (Brown & Whippen Eq.11)
function getVelocityCoeff(Ns_dim) {
  if (Ns_dim <= 25) return 0.80;
  if (Ns_dim >= 85) return 0.60;
  return interp(Ns_dim, 25, 85, 0.80, 0.60);
}

// ── Kitap: wicket gate açısı α₁ ──────────────────────────
// α₁: Ns 25→85 arası 15°→35° (Brown & Whippen)
function getAlpha1(Ns_dim) {
  if (Ns_dim <= 25) return 15;
  if (Ns_dim >= 85) return 35;
  return interp(Ns_dim, 25, 85, 15, 35);
}

// ── Kitap: hız oranı φ = u/V₁ ────────────────────────────
// Francis: Ns 25→85 arası 0.6→0.9 (Eq.12)
function getSpeedRatio_phi(turbineType, Ns_dim) {
  if (turbineType === 'francis') {
    if (Ns_dim <= 25) return 0.60;
    if (Ns_dim >= 85) return 0.90;
    return interp(Ns_dim, 25, 85, 0.60, 0.90);
  }
  if (turbineType === 'kaplan') {
    // Kaplan φ = 1.5–2.5 (s.898)
    if (Ns_dim <= 300) return 1.5;
    if (Ns_dim >= 1000) return 2.5;
    return interp(Ns_dim, 300, 1000, 1.5, 2.5);
  }
  return 0.46; // Pelton optimum u/V1 ≈ 0.46
}

// ── Kitap Tablo 3: Kaplan d/D ve kanat sayısı ────────────
function getKaplanParams(H) {
  // [H(m), blade_count, d_D_ratio, Ns_approx]
  const table = [
    [5,  3, 0.30, 1000],
    [20, 4, 0.40, 800],
    [40, 5, 0.50, 600],
    [50, 6, 0.55, 400],
    [60, 8, 0.60, 350],
    [70, 10,0.70, 300]
  ];
  if (H <= table[0][0]) return table[0];
  if (H >= table[table.length-1][0]) return table[table.length-1];
  for (let i = 0; i < table.length-1; i++) {
    if (H >= table[i][0] && H <= table[i+1][0]) {
      const t0 = table[i], t1 = table[i+1];
      const f  = (H - t0[0]) / (t1[0] - t0[0]);
      return [H, Math.round(t0[1] + f*(t1[1]-t0[1])),
              +(t0[2] + f*(t1[2]-t0[2])).toFixed(3),
              +(t0[3] + f*(t1[3]-t0[3])).toFixed(0)];
    }
  }
}

// ─────────────────────────────────────────────────────────
const calcTurbine = (req, res, next) => {
  try {
    const {
      turbineType = 'francis',
      netHead, flowRate, efficiency,
      frequency = 50, poles,
      safeFactor = 1.15, submergence
    } = req.body;

    const H     = parseFloat(netHead);
    const Q     = parseFloat(flowRate);
    const eta   = parseFloat(efficiency) / 100;
    const freq  = parseFloat(frequency);
    const p     = parseInt(poles);
    const ks    = parseFloat(safeFactor);
    const Hs    = submergence !== undefined ? parseFloat(submergence) : null;

    const g = 9.81, rho = 1000;

    // ── Temel güç hesapları ─────────────────────────────
    const n         = (120 * freq) / p;                       // dev/dak
    const omega     = (2 * Math.PI * n) / 60;                 // rad/s
    const P_hyd     = (rho * g * Q * H) / 1e6;               // MW
    const P_mech    = P_hyd * eta;                            // MW
    const torque    = (P_mech * 1e6) / omega;                 // N·m
    const P_design  = P_mech * ks;                            // MW

    // ── Boyutsuz özgül hız (IEC 60193 Eq.3b) ────────────
    const ns_dimless = (n * Math.sqrt(P_mech)) / Math.pow(H, 1.25);

    // ── Boyutlu özgül hız (rpm, m³/s, m) ────────────────
    const Ns_dim = (n * Math.sqrt(Q)) / Math.pow(H, 0.75);

    // ── Tip uyum kontrolü ────────────────────────────────
    const range  = NS_RANGES[turbineType];
    const ns_ok  = ns_dimless >= range.min && ns_dimless <= range.max;

    // ── Kavitasyon (Thoma) ───────────────────────────────
    const sigma_thoma    = 6.55e-6 * Math.pow(ns_dimless, 2.0);
    const Hs_allowed     = 10.3 - sigma_thoma * H;
    const cavitation_ok  = Hs !== null ? Hs <= Hs_allowed : null;

    // ── Deneysel σ_c (Kitap Tablo 4) ────────────────────
    const sigma_critical = getSigmaCritical(turbineType, Ns_dim);
    const sigma_margin   = sigma_critical ? +(sigma_thoma - sigma_critical).toFixed(5) : null;

    // ── Euler türbin denklemi ────────────────────────────
    // E = u(V1 - u)(1 + cosβ₂) [Pelton Eq.9]
    // H = (u2*Vu2 - u1*Vu1) / g [Genel Eq.8b]
    const V_jet  = Math.sqrt(2 * g * H);    // jet hızı (ideal)
    const phi    = getSpeedRatio_phi(turbineType, Ns_dim);
    const u1     = phi * V_jet;             // çevre hızı
    const D_runner = (u1 * 60) / (Math.PI * n); // runner çapı (m)

    // ── Francis/Kaplan geometri (Brown & Whippen) ────────
    let geometry = {};

    if (turbineType === 'francis') {
      const c       = getVelocityCoeff(Ns_dim);
      const alpha1  = getAlpha1(Ns_dim);           // derece
      const V1      = c * Math.sqrt(2 * g * H);    // giriş hızı (Eq.11)
      const u_blade = phi * V1;                    // kanat hızı
      const D_fr    = (u_blade * 60) / (Math.PI * n);

      // Gate yüksekliği (Eq.13): B = Q / (V1 * π * C * D * sinα1)
      const C_gate  = 0.95;
      const alpha1_rad = alpha1 * Math.PI / 180;
      const B_gate  = Q / (V1 * Math.PI * C_gate * D_fr * Math.sin(alpha1_rad));

      // Hız üçgeni (Eq.14): w1 = √(u²+V1²-2uV1cosα1)
      const w1      = Math.sqrt(u_blade**2 + V1**2 - 2*u_blade*V1*Math.cos(alpha1_rad));

      // Kanat açısı β1 (Eq.15)
      const sinB1   = (V1 / w1) * Math.sin(alpha1_rad);
      const beta1   = 180 - (Math.asin(Math.min(sinB1, 1)) * 180 / Math.PI);

      // Wicket gate sayısı (multiples of 4, 12-28)
      const nGates  = Math.min(28, Math.max(12, Math.round(D_fr * 8 / 4) * 4));

      geometry = {
        type: 'francis',
        V1:       +V1.toFixed(3),
        u1:       +u_blade.toFixed(3),
        D_runner: +D_fr.toFixed(4),
        B_gate:   +B_gate.toFixed(4),
        w1:       +w1.toFixed(3),
        beta1:    +beta1.toFixed(1),
        alpha1:   +alpha1.toFixed(1),
        nGates:   nGates,
        c_coeff:  +c.toFixed(3),
        phi:      +phi.toFixed(3)
      };
    }

    if (turbineType === 'kaplan') {
      const kp       = getKaplanParams(H);
      const nBlades  = kp[1];
      const dD_ratio = kp[2];
      const c_ax     = 0.55; // ortalama akış oranı 0.35–0.75
      const D_kap    = Math.sqrt(4 * Q / (Math.PI * (1 - dD_ratio**2) * c_ax * Math.sqrt(2*g*H)));
      const d_hub    = D_kap * dD_ratio;

      geometry = {
        type:    'kaplan',
        D_runner: +D_kap.toFixed(4),
        d_hub:    +d_hub.toFixed(4),
        dD_ratio: dD_ratio,
        nBlades:  nBlades,
        phi:      +phi.toFixed(3)
      };
    }

    if (turbineType === 'pelton') {
      // Pelton: E = u(V1-u)(1+cosβ2), max @ u = V1/2 → φ ≈ 0.46
      const beta2_deg = 12.5;  // tipik 10-15°
      const beta2_rad = beta2_deg * Math.PI / 180;
      const E_specific = u1 * (V_jet - u1) * (1 + Math.cos(beta2_rad));

      // Kova boyutları (Kadambi & Prasad, s.891)
      // B/d=3, e/d=0.35, T/d=0.85, L/d=2.65
      const d_jet   = Math.sqrt(4 * Q / (Math.PI * V_jet)); // jet çapı
      const B_bkt   = 3.0   * d_jet;    // kova genişliği
      const e_bkt   = 0.35  * d_jet;    // kova derinliği
      const T_bkt   = 0.875 * d_jet;    // kova kalınlığı
      const L_bkt   = 2.65  * d_jet;    // kova uzunluğu
      const nBuckets = 15;              // standart (s.897)

      // Nozul boyutları (Shepherd önerileri, s.892)
      // d1/d=1.3, d2/d=3.5, d3/d=1.375, α=75°, β=50°
      const d_nozzle = d_jet * 1.3;

      geometry = {
        type:      'pelton',
        V_jet:     +V_jet.toFixed(3),
        u1:        +u1.toFixed(3),
        phi:       +phi.toFixed(3),
        d_jet:     +d_jet.toFixed(4),
        D_runner:  +D_runner.toFixed(4),
        B_bucket:  +B_bkt.toFixed(4),
        L_bucket:  +L_bkt.toFixed(4),
        T_bucket:  +T_bkt.toFixed(4),
        d_nozzle:  +d_nozzle.toFixed(4),
        nBuckets:  nBuckets,
        beta2:     beta2_deg,
        E_specific:+E_specific.toFixed(2)
      };
    }

    const results = {
      success: true,
      module:  'turbine',
      reference: 'Handbook of Turbomachinery, Logan & Roy (2003), Ch.15 - Brown & Whippen',
      inputs:  req.body,
      results: {
        synchronousSpeed:  { value: +n.toFixed(1),           unit: 'dev/dak', label: 'Senkron Hız n' },
        angularVelocity:   { value: +omega.toFixed(3),        unit: 'rad/s',   label: 'Açısal Hız ω' },
        hydraulicPower:    { value: +P_hyd.toFixed(4),        unit: 'MW',      label: 'Hidrolik Güç P_h' },
        mechanicalPower:   { value: +P_mech.toFixed(4),       unit: 'MW',      label: 'Mekanik Güç P_m' },
        shaftTorque:       { value: +(torque/1000).toFixed(2),unit: 'kN·m',    label: 'Mil Torku T' },
        specificSpeedDL:   { value: +ns_dimless.toFixed(4),   unit: '',        label: 'Özgül Hız n_s (boyutsuz)', ok: ns_ok },
        specificSpeedDim:  { value: +Ns_dim.toFixed(2),       unit: 'rpm',     label: 'Özgül Hız N_s (boyutlu)' },
        thomaSigma:        { value: +sigma_thoma.toFixed(5),  unit: '',        label: 'Thoma σ (hesaplanan)' },
        ...(sigma_critical && {
          sigmaCritical:   { value: +sigma_critical.toFixed(4), unit: '',      label: 'σ_c (Kitap Tablo 4 — deneysel)', ok: sigma_thoma > sigma_critical }
        }),
        ...(sigma_margin !== null && {
          sigmaMargin:     { value: sigma_margin,              unit: '',       label: 'Kavitasyon Marjı (σ−σ_c)', ok: sigma_margin > 0 }
        }),
        allowedHs:         { value: +Hs_allowed.toFixed(3),   unit: 'm',      label: 'İzin Verilen Emme Yüksekliği H_s',
                             ...(cavitation_ok !== null && { ok: cavitation_ok }) },
        designPower:       { value: +P_design.toFixed(4),     unit: 'MW',     label: 'Tasarım Gücü (k_s=' + ks + ')' },

        // ── Geometri ──
        ...(geometry.D_runner !== undefined && {
          runnerDiameter:  { value: +(geometry.D_runner).toFixed(3), unit: 'm', label: 'Runner Çapı D' }
        }),
        ...(geometry.type === 'francis' && {
          gateHeight:      { value: +(geometry.B_gate).toFixed(3),  unit: 'm',    label: 'Wicket Gate Yüksekliği B' },
          relVelocityW1:   { value: +(geometry.w1).toFixed(3),      unit: 'm/s',  label: 'Göreli Hız w₁ (giriş)' },
          bladeAngleBeta1: { value: +(geometry.beta1).toFixed(1),   unit: '°',    label: 'Kanat Açısı β₁',
                             ok: geometry.beta1 > 90 && geometry.beta1 <= 135 },
          guideVaneAngle:  { value: +(geometry.alpha1).toFixed(1),  unit: '°',    label: 'Wicket Gate Açısı α₁' },
          wicketGateCount: { value: geometry.nGates,                unit: 'adet', label: 'Wicket Gate Sayısı' }
        }),
        ...(geometry.type === 'kaplan' && {
          hubDiameter:     { value: +(geometry.d_hub).toFixed(3),   unit: 'm',    label: 'Göbek Çapı d (hub)' },
          hubTipRatio:     { value: +(geometry.dD_ratio).toFixed(3),unit: '',     label: 'd/D Oranı (Kitap Tablo 3)' },
          bladeCount:      { value: geometry.nBlades,               unit: 'adet', label: 'Kanat Sayısı (Kitap Tablo 3)' }
        }),
        ...(geometry.type === 'pelton' && {
          jetDiameter:     { value: +(geometry.d_jet).toFixed(4),   unit: 'm',    label: 'Jet Çapı d_j' },
          jetVelocity:     { value: +(geometry.V_jet).toFixed(3),   unit: 'm/s',  label: 'Jet Hızı V₁' },
          bucketWidth:     { value: +(geometry.B_bucket).toFixed(3),unit: 'm',    label: 'Kova Genişliği B (=3d_j)' },
          bucketLength:    { value: +(geometry.L_bucket).toFixed(3),unit: 'm',    label: 'Kova Uzunluğu L (=2.65d_j)' },
          nozzleDiam:      { value: +(geometry.d_nozzle).toFixed(4),unit: 'm',    label: 'Nozul Çapı (=1.3d_j)' },
          bucketCount:     { value: geometry.nBuckets,              unit: 'adet', label: 'Kova Sayısı (standart)' },
          specificEnergy:  { value: +(geometry.E_specific).toFixed(2), unit: 'J/kg', label: 'Özgül Enerji E' }
        })
      },
      geometry,
      warnings: [
        !ns_ok && ('Özgül hız ' + ns_dimless.toFixed(3) + ' degeri ' + turbineType + ' icin tipik aralik disinda (' + range.min + '-' + range.max + ')'),
        cavitation_ok === false && ('Kavitasyon riski: Hs=' + Hs + 'm > izin verilen ' + Hs_allowed.toFixed(2) + 'm'),
        sigma_margin !== null && sigma_margin < 0 && ('σ < σ_c: Kavitasyon oluşabilir! Marj = ' + sigma_margin)
      ].filter(Boolean)
    };

    res.json(results);
  } catch (err) { next(err); }
};

module.exports = { calcTurbine };
