/**
 * Senkron Generatör Hesap Kontrolcüsü — Kapsamlı Versiyon
 * =========================================================
 * Kaynaklar:
 *   [SG2]  Ion Boldea, "Synchronous Generators", 2nd Ed., CRC Press, 2016
 *          Ch.7: Design of Synchronous Generators (s.321–405)
 *          Eq.(7.7–7.10)  Çıkış katsayısı C, Esson sabiti
 *          Eq.(7.18–7.19) Kutup adımı ve l/τ oranı
 *          Eq.(7.20–7.29) Stator oluk sayısı, sarım faktörü Kw1
 *          Eq.(7.26–7.32) Tur sayısı Wa, boş çalışma EMF Et
 *          Eq.(7.62–7.70) Hava aralığı hesabı (Carter, SCR)
 *          Eq.(7.72–7.77) Stator dilim geometrisi, diş/boyunduruk
 *          Eq.(7.78–7.82) Salient pole rotor tasarımı
 *          Eq.(7.209)     Demir kayıpları (Ky1, Kt1 ampirik katsayılar)
 *          Eq.(7.215)     Stator bakır kayıpları
 *          Tablo 7.1      Akım yoğunluğu aralıkları (soğutma tipine göre)
 *   [DREM] Pyrhönen, Jokinen, Hrabovcová, "Design of Rotating Electrical 
 *          Machines", Wiley, 2009
 *          Tablo 6.1      İzin verilen akı yoğunlukları
 *          Tablo 6.2      İzin verilen J ve A değerleri
 *   [SG1]  Ion Boldea, "Synchronous Generators", 1st Ed., Taylor & Francis, 2006
 *          Eq.(4.49–4.53) Senkron reaktans Xd, Xq hesabı
 * IEC 60034 ile uyumlu
 */

// ── Sabit tablolar (Kitap verileri) ──────────────────────

// DREM Tablo 6.1 – İzin verilen akı yoğunlukları (Salient-pole SG)
const FLUX_DENSITY_LIMITS = {
  airgap:    { min: 0.85, max: 1.05, unit: 'T', label: 'Hava Aralığı B_g1' },
  statorYoke:{ min: 1.0,  max: 1.5,  unit: 'T', label: 'Stator Boyunduruğu B_y1' },
  tooth:     { min: 1.6,  max: 2.0,  unit: 'T', label: 'Stator Dişi B_t1' },
  rotorYoke: { min: 1.0,  max: 1.5,  unit: 'T', label: 'Rotor Boyunduruğu' },
  poleCore:  { min: 1.3,  max: 1.8,  unit: 'T', label: 'Kutup Çekirdeği' }
};

// SG2 Tablo 7.1 – Akım yoğunlukları (soğutma tipine göre)
const CURRENT_DENSITY = {
  air:       { A_kAm: [30, 80],  J_stator: [3,6],   J_rotor: [3,5] },
  hydrogen:  { A_kAm: [90,120],  J_stator: [4,7],   J_rotor: [3,5] },
  water:     { A_kAm: [160,200], J_stator: [7,10],  J_rotor: [6,13] }
};

const calcGenerator = (req, res, next) => {
  try {
    const {
      // ── Nominal elektriksel parametreler ──────────────
      ratedPower,          // S_n (MVA)
      ratedVoltage,        // U_n (kV)
      powerFactor = 0.85,
      frequency   = 50,
      poles,               // p (toplam pol sayısı = 2p1)
      efficiency  = 98.5,  // η (%)
      coolingType = 'air', // air | hydrogen | water

      // ── Yalıtım sınıfı ────────────────────────────────
      insulationClass = 'F',

      // ── Stator geometrisi (opsiyonel girdi) ───────────
      statorDiameter,      // D_i (mm) — iç çap
      activeLength,        // l (mm)   — aktif uzunluk
      slotCount,           // N_s      — oluk sayısı
      conductorArea,       // A_c (mm²) — iletken kesiti

      // ── Tasarım akı yoğunlukları ──────────────────────
      airgapFluxDensity,   // B_g1 (T)  — tipik 0.85–1.05
      statorYokeFluxDensity, // B_y1 (T) — tipik 1.0–1.5
      toothFluxDensity,    // B_t1 (T)  — tipik 1.6–2.0

      // ── Hava aralığı hesabı ───────────────────────────
      SCR,                 // Kısa devre oranı (tipik 0.5–0.8)
      carterCoeff = 1.08,  // K_C — Carter katsayısı (tipik 1.05–1.15)
      satCoeff    = 0.1,   // K_sd — doyma katsayısı (tipik <0.25)

      // ── Çıkış katsayısı (SG2 Eq.7.9) ─────────────────
      outputCoeffC,        // C (kVA/m³) — Boldea Fig.7.7'den seçim
                           // Hidrojen. hava soğ.: ~9 kVA·min/m³ @ 100 MVA/pole
    } = req.body;

    const Sn     = parseFloat(ratedPower);
    const Un     = parseFloat(ratedVoltage);
    const pf     = parseFloat(powerFactor);
    const freq   = parseFloat(frequency);
    const p_pole = parseInt(poles);           // 2p1
    const p1     = p_pole / 2;               // çift sayısı
    const eta    = parseFloat(efficiency) / 100;

    // ── Temel elektriksel hesaplar ────────────────────
    const n      = (120 * freq) / p_pole;    // dev/dak
    const omega  = (2 * Math.PI * n) / 60;  // rad/s
    const Pn     = Sn * pf;                  // MW aktif güç
    const U_ph   = (Un * 1e3) / Math.sqrt(3); // V faz gerilimi
    const I_n    = (Sn * 1e6) / (Math.sqrt(3) * Un * 1e3); // A
    const losses = Sn * 1e6 * (1 - eta);    // W

    // ── Yalıtım sınıfı sıcaklık sınırı ────────────────
    const insulTemp = { B: 130, F: 155, H: 180 };

    // ── Sarım faktörü Kw1 (SG2 Eq.7.28–7.29) ─────────
    // Tam adım sarım varsayımı: Kq1 ≈ sin(π/6) / q·sin(π/6q)
    // q — oluk/pol/faz (henüz bilinmiyor, tipik 6–8 alınır)
    const q_typ  = 6; // tipik değer
    const Kq1    = Math.sin(Math.PI / 6) / (q_typ * Math.sin(Math.PI / (6 * q_typ)));
    const Ky1    = Math.sin(5 * Math.PI / 12); // y/τ = 5/6 kısaltma
    const Kw1    = +(Kq1 * Ky1).toFixed(4);

    // ── Stator geometrisi (girdi verilmişse kullan) ────
    const Di_m   = statorDiameter  ? parseFloat(statorDiameter)  / 1000 : null;
    const L_m    = activeLength    ? parseFloat(activeLength)    / 1000 : null;
    const Ns     = slotCount       ? parseInt(slotCount)                : null;
    const Ac_mm2 = conductorArea   ? parseFloat(conductorArea)          : null;

    // ── Kutup adımı τ (SG2 Eq.7.18) ──────────────────
    const tau = Di_m ? +(Math.PI * Di_m / p_pole).toFixed(4) : null;

    // ── Stator iç çap üst sınırı (SG2 Eq.7.12) ───────
    // U_max = π × D × n_max/60  ≤ 140–150 m/s (salient-pole)
    const n_max_pu = 2.0; // Francis hidro için tipik (SG2 s.322)
    const n_max    = n * n_max_pu;
    const D_max    = (140 * 60) / (Math.PI * n_max); // m
    const D_max_mm = +(D_max * 1000).toFixed(0);

    // ── Hava aralığı (SG2 Eq.7.67) ────────────────────
    // g = 4×10⁻⁷ × A×τ / ((xd−0.1)×Bg1)
    // A — lineer akım yükü, Bg1 — hava aralığı akı yoğunluğu
    let g_mm = null, A_kAm = null;
    if (Di_m && L_m) {
      const Bg1  = airgapFluxDensity ? parseFloat(airgapFluxDensity) : 0.92;
      // A = 6×Wa×a×In / (π×D)  — Wa ve a henüz bilinmiyor, ampirik kullan
      const A_Apm = (CURRENT_DENSITY[coolingType].A_kAm[0] + CURRENT_DENSITY[coolingType].A_kAm[1]) / 2 * 1000;
      A_kAm = +(A_Apm / 1000).toFixed(1);
      const tau_m  = Math.PI * Di_m / p_pole;
      const xd_val = SCR ? (1 / parseFloat(SCR)) : 2.0;
      g_mm = +(4e-7 * A_Apm * tau_m / ((xd_val - 0.1) * Bg1) * 1000).toFixed(2);
    }

    // ── Slot pitch τ_s ─────────────────────────────────
    const tau_s = (Di_m && Ns) ? +(Math.PI * (Di_m + (g_mm ? 2 * g_mm/1000 : 0)) / Ns * 1000).toFixed(2) : null;

    // ── Oluk/pol/faz q ────────────────────────────────
    const q_calc = Ns ? +(Ns / (p_pole * 3)).toFixed(3) : null;

    // ── Akım yoğunluğu kontrol ────────────────────────
    const Jlimits = CURRENT_DENSITY[coolingType];
    const J_stator = Ac_mm2 ? +(I_n / Ac_mm2).toFixed(3) : null;
    const J_stator_ok = J_stator ? (J_stator >= Jlimits.J_stator[0] && J_stator <= Jlimits.J_stator[1]) : null;

    // ── Stator slot alanı (SG2 Eq.7.75) ──────────────
    // A_slot = 6×Wa×In / (Ns × Kfill × jcos)
    // Yaklaşım: bilinen değerlerden
    let A_slot_mm2 = null;
    if (Ns && Ac_mm2) {
      // Her olukta 2 iletken (çift katman), toplam akım = In
      const conductorsPerSlot = 2;
      A_slot_mm2 = +(conductorsPerSlot * Ac_mm2 / 0.4).toFixed(1); // Kfill=0.4
    }

    // ── Stator diş akı yoğunluğu (SG2 Eq.7.77) ───────
    // B_tmax = B_g1 × τ_s / (τ_s − b_s)
    // b_s / τ_s ≈ 0.4–0.45 (Eq.7.74)
    let B_tooth = null;
    if (airgapFluxDensity && tau_s) {
      const Bg1  = parseFloat(airgapFluxDensity);
      const bs_ts = 0.42;
      B_tooth = +(Bg1 * tau_s / ((1 - bs_ts) * tau_s)).toFixed(3);
    }

    // ── Stator boyunduruk yüksekliği (SG2 Eq.7.76) ────
    // h_ys = B_g1 × τ / (π × B_y1)
    let h_ys_mm = null;
    if (airgapFluxDensity && tau && statorYokeFluxDensity) {
      h_ys_mm = +(parseFloat(airgapFluxDensity) * tau / (Math.PI * parseFloat(statorYokeFluxDensity)) * 1000).toFixed(1);
    }

    // ── Kutup ayakkabısı genişliği (SG2 Eq.7.79) ──────
    // α_i = b_p / τ ≈ 0.66–0.75
    let b_pole_mm = null;
    if (tau) {
      const alpha_i = 0.70; // tipik orta değer
      b_pole_mm = +(alpha_i * tau * 1000).toFixed(1);
    }

    // ── Demir kayıpları (SG2 Eq.7.209) ───────────────
    // p_Fe = p10 × (f/50)^1.3 × [Ky1×(By1/1.0)² × Gy1 + Kt1×(Bt1/1.03)² × Gt1]
    // Ky1 ≈ 1.4, Kt1 ≈ 2.0 (ampirik, machining katsayıları)
    // Ağırlık yaklaşımı için geometri gerekiyor
    let P_fe = null;
    if (Di_m && L_m && airgapFluxDensity && statorYokeFluxDensity && toothFluxDensity) {
      const p10  = 2.0;  // W/kg @ 1T, 50Hz (tipik M270-50A)
      const Bg1  = parseFloat(airgapFluxDensity);
      const By1  = parseFloat(statorYokeFluxDensity);
      const Bt1  = parseFloat(toothFluxDensity);
      const Ky1  = 1.4, Kt1 = 2.0;
      const rho_iron = 7650; // kg/m³
      // Yaklaşık ağırlıklar (hacim × yoğunluk)
      const h_ys_m = h_ys_mm ? h_ys_mm / 1000 : 0.15;
      const V_yoke = Math.PI * (Di_m + h_ys_m) * h_ys_m * L_m;
      const h_slot = tau_s ? tau_s / 1000 * 3.5 : 0.1; // h_s ≈ 3.5 × b_s
      const V_teeth = (Ns || 36) * (tau_s ? (1 - 0.42) * tau_s / 1000 : 0.04) * h_slot * L_m;
      const G_y1 = V_yoke  * rho_iron;
      const G_t1 = V_teeth * rho_iron;
      const f_ratio = Math.pow(freq / 50, 1.3);
      P_fe = +(p10 * f_ratio * (Ky1 * Math.pow(By1/1.0, 2) * G_y1 + Kt1 * Math.pow(Bt1/1.03, 2) * G_t1) / 1000).toFixed(2);
    }

    // ── Stator bakır kayıpları (SG2 Eq.7.215) ─────────
    // p_Cus = 3 × R1_dc × KR × I_n²
    // R1_dc = ρ × l_turn / A_c  (l_turn ≈ 2×(l + τ×1.3) uç bağlantı dahil)
    let P_cu = null;
    if (Ac_mm2 && Di_m && L_m) {
      const rho_cu = 1.75e-8; // Ω·m @ 75°C
      const KR     = 1.15;    // cilt etkisi katsayısı (Roebel bar için ≤1.33)
      const l_coil = 2 * (L_m + (tau || 0.8) * 1.3); // m — tur uzunluğu
      // Toplam seri tur sayısı yaklaşımı
      const Wa_approx = Ns ? Math.ceil(Ns / 3) : 50;
      const R1_dc     = rho_cu * Wa_approx * l_coil / (Ac_mm2 * 1e-6);
      P_cu = +(3 * R1_dc * KR * I_n * I_n / 1000).toFixed(2); // kW
    }

    // ── Senkron reaktans (SG1 Eq.4.49–4.52) ──────────
    // X_dm = (6μ0×ω×(Wa×Kw1)²×τ×l) / (π²×KC×(1+Ksd)×p1×g)
    // X_d  = X_sl + X_dm
    let Xd_pu = null, Xq_pu = null;
    if (Di_m && L_m && g_mm) {
      const g_m    = g_mm / 1000;
      const tau_m2 = tau || Math.PI * Di_m / p_pole;
      const Wa_approx = Ns ? Math.ceil(Ns / 3) : 50;
      const mu0   = 4 * Math.PI * 1e-7;
      // Kc * (1+Ksd) ≈ 1.08 * 1.10 = 1.188
      const KC_Ksd = carterCoeff * (1 + satCoeff);
      const X_dm_ohm = (6 * mu0 * omega * Math.pow(Wa_approx * Kw1, 2) * tau_m2 * L_m) /
                       (Math.PI * Math.PI * KC_Ksd * p1 * g_m);
      const X_base = U_ph / I_n;
      const X_sl   = 0.12 * X_base; // stator kaçak reaktans ≈ 0.12 p.u.
      const X_d    = X_sl + X_dm_ohm;
      Xd_pu = +(X_d / X_base).toFixed(3);
      // Xq ≈ Kq × Xd, Kq ≈ 0.6–0.7 salient-pole için (SG1)
      const Kq_factor = 0.65;
      Xq_pu = +(Xd_pu * Kq_factor).toFixed(3);
    }

    // ── SCR hesabı ────────────────────────────────────
    const SCR_calc = Xd_pu ? +(1 / Xd_pu).toFixed(3) : null;

    // ── Toplam kayıp ve verim ─────────────────────────
    const P_total_loss_kW = (P_fe !== null && P_cu !== null) ? +(P_fe + P_cu).toFixed(1) : null;

    // ── Akım yoğunluğu/alan yükü kontrol ─────────────
    const J_in_range     = J_stator_ok;
    const B_tooth_ok     = toothFluxDensity ?
      (parseFloat(toothFluxDensity) >= FLUX_DENSITY_LIMITS.tooth.min && parseFloat(toothFluxDensity) <= FLUX_DENSITY_LIMITS.tooth.max) : null;
    const B_yoke_ok      = statorYokeFluxDensity ?
      (parseFloat(statorYokeFluxDensity) >= FLUX_DENSITY_LIMITS.statorYoke.min && parseFloat(statorYokeFluxDensity) <= FLUX_DENSITY_LIMITS.statorYoke.max) : null;
    const B_air_ok       = airgapFluxDensity ?
      (parseFloat(airgapFluxDensity) >= FLUX_DENSITY_LIMITS.airgap.min && parseFloat(airgapFluxDensity) <= FLUX_DENSITY_LIMITS.airgap.max) : null;

    const results = {
      success:   true,
      module:    'generator',
      reference: 'Boldea SG2 (2016) Ch.7 + Pyrhönen DREM (2009) + Boldea SG1 (2006) Ch.4',
      inputs:    req.body,
      results: {
        // ── Temel elektriksel ──────────────────────────
        activePower:     { value: +Pn.toFixed(4),          unit: 'MW',      label: 'Aktif Güç P_n' },
        nominalCurrent:  { value: +I_n.toFixed(2),         unit: 'A',       label: 'Nominal Akım I_n' },
        phaseVoltage:    { value: +(U_ph/1000).toFixed(4), unit: 'kV',      label: 'Faz Gerilimi U_ph' },
        syncSpeed:       { value: +n.toFixed(1),           unit: 'dev/dak', label: 'Senkron Hız n' },
        angularVelocity: { value: +omega.toFixed(3),       unit: 'rad/s',   label: 'Açısal Hız ω' },
        totalLosses:     { value: +(losses/1000).toFixed(2), unit: 'kW',    label: 'Toplam Kayıp (η='+efficiency+'%)' },
        insulationLimit: { value: insulTemp[insulationClass], unit: '°C',   label: 'Yalıtım Sınıfı '+insulationClass+' Sınırı' },

        // ── Sarım faktörü (SG2 Eq.7.28-7.29) ──────────
        windingFactor:   { value: Kw1,  unit: '',           label: 'Sarım Faktörü K_w1 (Boldea Eq.7.28-7.29)' },

        // ── Rotor geometri sınırları (SG2 Eq.7.12) ─────
        maxRotorDiameter:{ value: D_max_mm, unit: 'mm',     label: 'Maks. Rotor Çapı (140m/s çevre hızı, SG2 Eq.7.12)' },

        // ── Stator geometrisi (girilmişse) ─────────────
        ...(tau !== null && {
          polePitch:     { value: +(tau*1000).toFixed(1), unit: 'mm',      label: 'Kutup Adımı τ (SG2 Eq.7.18)' }
        }),
        ...(q_calc !== null && {
          slotsPerPolephase: { value: q_calc, unit: '',    label: 'Oluk/Pol/Faz q (SG2 Eq.7.20-7.21)' }
        }),
        ...(tau_s !== null && {
          slotPitch:     { value: tau_s, unit: 'mm',       label: 'Oluk Adımı τ_s' }
        }),
        ...(g_mm !== null && {
          airGap:        { value: g_mm, unit: 'mm',        label: 'Hava Aralığı g (SG2 Eq.7.67)' }
        }),

        // ── Akı yoğunluğu kontrolleri (DREM Tablo 6.1) ─
        ...(B_air_ok !== null && {
          checkBgap:     { value: parseFloat(airgapFluxDensity).toFixed(3), unit: 'T',
                          label: 'B_g1 (DREM Tab.6.1: 0.85–1.05T)', ok: B_air_ok }
        }),
        ...(B_tooth_ok !== null && {
          checkBtooth:   { value: parseFloat(toothFluxDensity).toFixed(3), unit: 'T',
                          label: 'B_t1 (DREM Tab.6.1: 1.6–2.0T)', ok: B_tooth_ok }
        }),
        ...(B_yoke_ok !== null && {
          checkByoke:    { value: parseFloat(statorYokeFluxDensity).toFixed(3), unit: 'T',
                          label: 'B_y1 (DREM Tab.6.1: 1.0–1.5T)', ok: B_yoke_ok }
        }),
        ...(h_ys_mm !== null && {
          yokeHeight:    { value: h_ys_mm, unit: 'mm',     label: 'Stator Boyunduruk Yüksekliği h_ys (SG2 Eq.7.76)' }
        }),
        ...(B_tooth !== null && {
          toothFluxCalc: { value: B_tooth, unit: 'T',      label: 'Hesaplanan Diş Akı Yoğunluğu (SG2 Eq.7.77)', ok: B_tooth <= 2.0 }
        }),

        // ── Kutup ayakkabısı ───────────────────────────
        ...(b_pole_mm !== null && {
          poleShoeWidth: { value: b_pole_mm, unit: 'mm',   label: 'Kutup Ayakkabısı b_p (α_i=0.70, SG2 Eq.7.79)' }
        }),

        // ── Akım yoğunluğu (DREM Tablo 6.2) ───────────
        ...(J_stator !== null && {
          currentDensityJ: { value: J_stator, unit: 'A/mm²',
                             label: 'Stator Akım Yoğunluğu J (DREM Tab.6.2: '+Jlimits.J_stator[0]+'–'+Jlimits.J_stator[1]+' A/mm²)',
                             ok: J_in_range }
        }),

        // ── Kayıplar (SG2 Eq.7.209, 7.215) ────────────
        ...(P_fe !== null && {
          ironLoss:      { value: P_fe, unit: 'kW',        label: 'Demir Kayıpları P_Fe (SG2 Eq.7.209)' }
        }),
        ...(P_cu !== null && {
          copperLoss:    { value: P_cu, unit: 'kW',        label: 'Bakır Kayıpları P_Cu (SG2 Eq.7.215)' }
        }),
        ...(P_total_loss_kW !== null && {
          calcLoss:      { value: P_total_loss_kW, unit: 'kW', label: 'Toplam Hesaplanan Kayıp (Fe+Cu)' }
        }),

        // ── Reaktanslar (SG1 Eq.4.49-4.52) ────────────
        ...(Xd_pu !== null && {
          Xd:            { value: Xd_pu, unit: 'p.u.',     label: 'Senkron Reaktans X_d (SG1 Eq.4.49-4.52)', ok: Xd_pu <= 2.5 },
          Xq:            { value: Xq_pu, unit: 'p.u.',     label: 'Senkron Reaktans X_q (SG1 Eq.4.51)' },
          SCR_calculated:{ value: SCR_calc, unit: '',       label: 'Kısa Devre Oranı SCR = 1/X_d',
                          ok: SCR_calc >= 0.4 && SCR_calc <= 0.8 }
        }),
      },
      warnings: [
        J_in_range === false && 'Stator akım yoğunluğu J='+J_stator+' A/mm² DREM Tablo 6.2 araliginin disinda ('+Jlimits.J_stator[0]+'–'+Jlimits.J_stator[1]+' A/mm²)',
        B_air_ok  === false  && 'Hava aralığı akısı B_g1 DREM Tablo 6.1 araliginin disinda (0.85–1.05T)',
        B_tooth_ok === false && 'Diş akısı B_t1 DREM Tablo 6.1 araliginin disinda (1.6–2.0T)',
        B_yoke_ok  === false && 'Boyunduruk akısı B_y1 DREM Tablo 6.1 araliginin disinda (1.0–1.5T)',
        SCR_calc !== null && (SCR_calc < 0.4 || SCR_calc > 0.8) && 'SCR='+SCR_calc+' hidroelektrik generatör tipik araliğinin (0.4–0.8) disinda',
        B_tooth !== null && B_tooth > 2.0 && 'Diş akısı hesaplanan '+B_tooth+'T, max 2.0T sinirini asiyor!'
      ].filter(Boolean)
    };

    res.json(results);
  } catch (err) { next(err); }
};

module.exports = { calcGenerator };
