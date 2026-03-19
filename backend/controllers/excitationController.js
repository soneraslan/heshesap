/**
 * İkaz Sistemi Tasarım Kontrolcüsü — Kapsamlı Versiyon
 * =====================================================
 * Kaynak: Li Jicheng, "Design and Application of Modern Synchronous
 *         Generator Excitation Systems", Wiley / China Electric Power
 *         Press, 2019 (666 sayfa)
 *
 * Bölüm Referansları:
 *   Ch.4.3  — Geçici durum karakteristikleri (tavan gerilimi, VRR, HIR)
 *   Ch.4.3.4 — Frekans cevabı (faz marjı ≥40°, kazanç marjı ≥6dB)
 *   Ch.5.4.3 — PI AVR parametre ayarı (KA, Ti)
 *   Ch.5.4.4 — PSS parametre ayarı
 *   Ch.6    — 3-faz köprü doğrultucu (Ud0 = 1.35E, Eq.6.14)
 *   Ch.12   — İkaz trafosu (kapasite, aşırı yük ısınması, Eq.12.2–12.6)
 *   Ch.13   — Tiristor parametre seçimi (URRM, soğutma, kayıp)
 *   Ch.14   — De-ikaz sistemi (lineer direnç, süre Eq.14.13–14.14)
 *   Ch.15   — Gerçek sistem örneği: Xiangjiaba 800MW HES
 * IEEE 421.5 standartları ile birlikte kullanılır.
 */

const calcExcitation = (req, res, next) => {
  try {
    const {
      // ── Generatör referans değerleri ──────────────────
      ratedPower,          // S_n (MVA)
      ratedVoltage,        // U_n (kV)
      powerFactor = 0.85,
      fieldCurrent,        // I_fd (A) — nominal yük
      fieldVoltage,        // V_fd (V) — nominal yük
      openCircuitFieldV,   // V_fd0 (V) — boş çalışma (opsiyonel)

      // ── İkaz sistemi tipi ─────────────────────────────
      excitationType = 'static', // static | brushless | dc

      // ── IEEE 421.5 sınır değerleri ────────────────────
      vMaxPU = 7.3,        // p.u.
      vMinPU = -6.0,       // p.u.
      avrGain = 200,       // K_A

      // ── Ch.4.3.1: Tavan gerilimi faktörü ─────────────
      ceilingVoltagePU,    // Ufc/Uf1 — tavan gerilimi katı (p.u.)
                           // Thyristor statik: ≥1.8, fırçasız: ≥1.8, IEEE421: ≥1.6
      exciterTimeConst,    // Te (s) — ikaz sistemi zaman sabiti

      // ── Ch.5.4.3: PI AVR parametre ayarı ─────────────
      generatorTimeConst,  // T'do (s) — generatör geçici zaman sabiti
      thyristorGain,       // KM (kazanç: tipik 4.2 statik tiristör)
      detectionTimeConst,  // TR (s) — gerilim algılama döngüsü zaman sabiti (tipik 0.02)
      cutoffFreqRad,       // ωc (rad/s) — kesim frekansı (tipik 6–10)

      // ── Ch.12: İkaz trafosu ───────────────────────────
      trafoV1,             // primer (kV)
      trafoV2,             // sekonder (V)
      safetyFactor = 1.25, // k_s
      trafoEfficiency = 98,// η (%)
      forcedExcitationPU = 2.0, // zorunlu ikaz akımı katı (tipik 2×nominal)

      // ── Ch.13: Tiristor ───────────────────────────────
      thyristorBridges = 4,    // köprü sayısı (N-1 prensibi)
      currentMarginFactor = 2.0, // K_i (güvenlik katsayısı, tipik 2.0)
      coolingType = 'AF',      // AN (doğal) | AF (zorlanmış hava)

      // ── Ch.14: De-ikaz ────────────────────────────────
      deExcitationResist,  // R (Ω) — söndürme direnci (tipik 2–3×R_f)
      rotorOvervoltPU = 4.0 // maksimum rotor fazla gerilimi katı (≤4–5×Vfd_rated)
    } = req.body;

    // ── Temel değerler ────────────────────────────────
    const Sn   = parseFloat(ratedPower);
    const Un   = parseFloat(ratedVoltage);
    const pf   = parseFloat(powerFactor);
    const Ifd  = parseFloat(fieldCurrent);
    const Vfd  = parseFloat(fieldVoltage);
    const Vmax = parseFloat(vMaxPU);
    const Vmin = parseFloat(vMinPU);
    const Ka   = parseFloat(avrGain);
    const ks   = parseFloat(safetyFactor);
    const tEff = parseFloat(trafoEfficiency) / 100;
    const Kfe  = parseFloat(forcedExcitationPU);
    const nb   = parseInt(thyristorBridges);
    const Ki   = parseFloat(currentMarginFactor);
    const Tdop = generatorTimeConst  ? parseFloat(generatorTimeConst)  : null;
    const KM   = thyristorGain       ? parseFloat(thyristorGain)       : 4.2;
    const TR   = detectionTimeConst  ? parseFloat(detectionTimeConst)  : 0.02;
    const wc   = cutoffFreqRad       ? parseFloat(cutoffFreqRad)       : 6.0;
    const Ucf  = ceilingVoltagePU    ? parseFloat(ceilingVoltagePU)    : null;
    const Te   = exciterTimeConst    ? parseFloat(exciterTimeConst)    : null;

    // ── Alan gücü ─────────────────────────────────────
    const P_field = (Vfd * Ifd) / 1000; // kW

    // ── IEEE p.u. sınır gerilimleri ───────────────────
    const V_max_V = Vmax * Vfd;
    const V_min_V = Vmin * Vfd;
    const I_fd_max = Vmax * Ifd; // zorunlu ikaz akımı

    // ── İkaz kapasitesi ───────────────────────────────
    const S_exc = (V_max_V * I_fd_max / 1000) * ks; // kVA

    // ── Ch.4.3.1: Tavan Gerilimi Faktörü (Ceiling Voltage Factor)
    // IEEE 421: statik tiristör ≥ 1.8 p.u. önerilir
    let ceiling_ok = null, R_vrr = null, HIR_ok = null;
    if (Ucf !== null) {
      ceiling_ok = Ucf >= 1.8;

      // Gerilim Cevap Oranı (VRR) — Ch.4.3.1.2
      // Tiristör statik: adım değişim → R = 4*(Ufc/Uf1 - 1) (Eq.4.29)
      R_vrr = 4 * (Ucf - 1);

      // HIR (Yüksek Başlangıç Cevabı): te ≤ 0.0333s → HIR
      if (Te !== null) {
        HIR_ok = Te <= 0.0333;
        // Üstel değişim için VRR (Eq.4.25):
        R_vrr = (Ucf - 1) * (8 * Te * (Math.exp(-0.5 / Te) - 1) + 4);
      }
    }

    // ── Ch.5.4.3: PI AVR Parametre Ayarı ─────────────
    // KA = ωc × T'do / KM  (Eq.5.42)
    // Ti = 0.527 / ωc  (20 log(Ti·ωc) = 10 dB koşulu)
    // İntegral zaman sabiti: Ti = 4×TR (pratik önerim)
    let KA_calc = null, Ti_calc = null, Ti_alt = null;
    if (Tdop !== null) {
      KA_calc = wc * Tdop / KM;
      Ti_calc = 0.527 / wc;
      Ti_alt  = 4 * TR; // Li Jicheng s.153 önerisi
    }

    // AVR kazancı uyum kontrolü (Tablo 4.2: G=50–800 p.u.)
    const Ka_ok     = Ka >= 50 && Ka <= 800;
    // Faz marjı önerileri (Tablo 4.1: ≥40°, kazanç marjı ≥6dB)
    const phase_margin_min = 40; // derece
    const gain_margin_min  = 6;  // dB

    // ── Ch.6: 3-Faz Köprü Doğrultucu — Ud0 = 1.35E (Eq.6.14) ──
    // Sekonder faz-faz geriliminden DC çıkış
    let Ud0 = null, commutReact = null;
    if (trafoV2) {
      const V2 = parseFloat(trafoV2);
      Ud0 = 1.35 * V2;          // V — kontrol açısı α=0, γ=0 için
      // Kommutasyon reaktansı yaklaşımı: Xγ = uk% × V2²/S_exc (basitleştirilmiş)
    }

    // ── Ch.12: İkaz Trafosu ─────────────────────────
    let S_trafo = null, V_trafo_ratio = null, I_sec_rated = null;
    let forcedTempRise = null, heatingTimeConst = null;
    if (trafoV1 && trafoV2) {
      const V1 = parseFloat(trafoV1) * 1000;  // V
      const V2 = parseFloat(trafoV2);          // V
      V_trafo_ratio = +(V1 / V2).toFixed(3);
      S_trafo       = S_exc / tEff;            // kVA
      I_sec_rated   = (S_exc * 1000) / (V2 * Math.sqrt(3)); // A

      // Ch.12 Eq.12.3: Zorunlu ikaz sırasında ısınma
      // θ_b = θ_N × (I_forced / I_rated)^1.6
      const theta_N  = 80; // °C — tipik F sınıfı sargı ısınması (s.374 örnek)
      forcedTempRise = +(theta_N * Math.pow(Kfe, 1.6)).toFixed(1);

      // Ch.12 Eq.12.5–12.6: Isınma zaman sabiti
      // T = 165 × θ_b / J_b^2  (bakır sargı için)
      const J_N = 2.0; // A/mm² — tipik nominal akım yoğunluğu
      const J_b = Kfe * J_N;
      heatingTimeConst = +(165 * forcedTempRise / (J_b * J_b)).toFixed(0); // saniye
    }

    // ── Ch.13: Tiristor Parametre Seçimi ─────────────
    // Tiristor ortalama akımı (Ch.15 s.523 formülü):
    // I_T(AV) = 0.577 × I_bridge_arm / 1.57
    // I_bridge_arm = Kfe × Ifd / (nb × 0.95) × Ki
    let I_bridge_arm = null, I_thyristor_avg = null, I_thyristor_selected = null;
    let P_rect_loss = null;
    if (Ifd) {
      I_bridge_arm      = (Kfe * Ifd) / (nb * 0.95);   // A (N-1 paylaşım, dağılım ≥0.95)
      I_thyristor_avg   = 0.577 * I_bridge_arm / 1.57;  // A ortalama
      I_thyristor_selected = +(Ki * I_thyristor_avg).toFixed(0); // A seçim değeri (×Ki)

      // Soğutma tipi önerisi
      // AF: 200–2000A; AN: <200A; ısı borusu: >2000A (s.407–411)
      // Rectifier kayıp tahmini: ~10–11 kW/köprü (Xiangjiaba verisi, s.523)
      P_rect_loss = +(nb * 11 * (I_bridge_arm / 2200)).toFixed(1); // kW (2200A baz alınarak ölçeklendi)
    }

    // Tiristor ters tepe gerilimi (URRM):
    // URRM = 2.45 × Ud0 (6-nabızlı köprü için) — Ch.13 referans
    const URRM = Ud0 ? +(2.45 * Ud0).toFixed(0) : null;

    // ── Ch.14: De-ikaz Süresi (Lineer Direnç) ────────
    // Eq.14.14: i_f = I_f0 × exp(-[R + R_f]/L_f × t)
    // T_de = L_f / (R + R_f) — de-ikaz zaman sabiti
    // Rotor fazla gerilimi: U_fm = I_f0 × R ≤ 4–5 × V_fd_rated
    let R_deExc = null, T_de = null, V_overvolt = null, overvolt_ok = null;
    if (deExcitationResist && Ifd && Vfd) {
      R_deExc      = parseFloat(deExcitationResist);
      V_overvolt   = Ifd * R_deExc;           // V — rotor fazla gerilimi
      overvolt_ok  = V_overvolt <= rotorOvervoltPU * Vfd;
      // R_f ≈ V_fd / I_fd (alan sargısı direnci yaklaşımı)
      const R_f    = Vfd / Ifd;
      // T_de yaklaşımı (eksik L_f için T_do' ve R_f kullanılır)
      // L_f = T'do × R_f  (yaklaşık)
      if (Tdop) {
        const L_f  = Tdop * R_f;
        T_de       = +(L_f / (R_deExc + R_f)).toFixed(3);
      }
    }

    // ── Tip etiketleri ────────────────────────────────
    const typeLabels = {
      static:    'Statik Tiristor (ST1A / SEP) — Inherent HIR',
      brushless: 'Fırçasız Döner AC İkaz (AC1A)',
      dc:        'DC İkazlı (DC1A)'
    };

    // ── AVR kazancı IEEE 421.5 kontrolü ──────────────
    const Ka_ieee = Ka >= 100 && Ka <= 400;

    const results = {
      success:   true,
      module:    'excitation',
      reference: 'Li Jicheng (2019) Ch.4-5-6-12-13-14 + IEEE 421.5',
      inputs:    req.body,
      results: {
        // ── Temel ──────────────────────────────────
        fieldPower:       { value: +P_field.toFixed(2),    unit: 'kW',  label: 'Alan Gücü P_fd' },
        excType:          { value: typeLabels[excitationType], unit: '', label: 'İkaz Tipi' },
        vMaxVolt:         { value: +V_max_V.toFixed(1),    unit: 'V',   label: 'V_max ('+Vmax+' p.u.)' },
        vMinVolt:         { value: +V_min_V.toFixed(1),    unit: 'V',   label: 'V_min ('+Vmin+' p.u.)' },
        ifdMax:           { value: +I_fd_max.toFixed(1),   unit: 'A',   label: 'Maks. Alan Akımı I_fd_max' },
        excCapacity:      { value: +S_exc.toFixed(2),      unit: 'kVA', label: 'İkaz Kapasitesi (k_s='+ks+')' },
        avrGainCheck:     { value: Ka, unit: '',            label: 'AVR Kazancı K_A (IEEE 421.5)',
                           ok: Ka_ieee },

        // ── Ch.4.3.1: Tavan Gerilimi & VRR ──────────
        ...(Ucf !== null && {
          ceilingFactor:  { value: Ucf.toFixed(2),         unit: 'p.u.', label: 'Tavan Gerilimi Faktörü U_fc/U_f1 (Li Ch.4)', ok: ceiling_ok },
          voltRespRatio:  { value: R_vrr !== null ? +R_vrr.toFixed(3) : '—', unit: '/s',  label: 'Gerilim Cevap Oranı R (VRR) (Eq.4.25–4.29)' }
        }),
        ...(HIR_ok !== null && {
          hirStatus:      { value: HIR_ok ? 'Evet — ≤0.1s' : 'Hayır — >0.1s', unit: '', label: 'HIR (Yüksek Başlangıç Cevabı) (Li s.88)', ok: HIR_ok }
        }),

        // ── Ch.5.4.3: PI AVR Parametre Ayarı ─────────
        ...(KA_calc !== null && {
          kaCalc:         { value: +KA_calc.toFixed(2),    unit: '',    label: 'AVR Kazancı K_A (Hesaplanan, Eq.5.42)' },
          tiCalc:         { value: +Ti_calc.toFixed(4),    unit: 's',   label: 'İntegral Süresi T_i (20log koşulu)' },
          tiAlt:          { value: +Ti_alt.toFixed(4),     unit: 's',   label: 'İntegral Süresi T_i (4×T_R önerisi, Li s.153)' }
        }),

        // ── Ch.6: Rectifier DC Gerilimi ──────────────
        ...(Ud0 !== null && {
          dcVoltage:      { value: +Ud0.toFixed(1),        unit: 'V',   label: 'Doğrultucu Çıkış Ud0=1.35E (Eq.6.14)' }
        }),
        ...(URRM !== null && {
          thyristorURRM:  { value: URRM,                    unit: 'V',   label: 'Tiristor URRM = 2.45×Ud0 (Ch.13)' }
        }),

        // ── Ch.12: İkaz Trafosu ───────────────────────
        ...(V_trafo_ratio && {
          trafoRatio:     { value: V_trafo_ratio,           unit: ':1',  label: 'Trafo Çeviri Oranı (Ch.12)' },
          trafoCapacity:  { value: +S_trafo.toFixed(2),     unit: 'kVA', label: 'Trafo Kapasitesi (η='+trafoEfficiency+'%)' },
          secCurrent:     { value: +I_sec_rated.toFixed(1), unit: 'A',   label: 'Sek. Nominal Akım' },
          forcedTempRise: { value: forcedTempRise,           unit: '°C',  label: 'Zorunlu İkaz Isınması θ_b (Eq.12.3)',
                           ok: forcedTempRise <= 155 },
          heatingTimeConst:{ value: heatingTimeConst,        unit: 's',   label: 'Isınma Zaman Sabiti T (Eq.12.5-12.6)' }
        }),

        // ── Ch.13: Tiristor ───────────────────────────
        ...(I_thyristor_selected !== null && {
          thyBridgeArm:   { value: +I_bridge_arm.toFixed(1), unit: 'A',  label: 'Köprü Kol Akımı (N-1 prensibi, Ch.15)' },
          thySelected:    { value: I_thyristor_selected,      unit: 'A',  label: 'Tiristor Seçim Akımı (×K_i='+Ki+', Ch.13)' },
          cooling:        { value: coolingType + (I_thyristor_selected < 200 ? ' (AN uygun)' : I_thyristor_selected <= 2000 ? ' (AF uygun)' : ' (Isı borusu önerilir)'),
                           unit: '', label: 'Soğutma Önerisi (Li s.407–411)' },
          rectLoss:       { value: P_rect_loss,               unit: 'kW', label: 'Tahmini Rectifier Kaybı' }
        }),

        // ── Ch.14: De-ikaz ─────────────────────────────
        ...(V_overvolt !== null && {
          deExcOvervolt:  { value: +V_overvolt.toFixed(1),   unit: 'V',  label: 'Rotor Fazla Gerilimi U_fm=I_fd×R (Eq.14.14)',
                           ok: overvolt_ok },
          deExcMultiple:  { value: +(V_overvolt/Vfd).toFixed(2), unit: '×Vfd_rated', label: 'Fazla Gerilim Katı (sınır: '+rotorOvervoltPU+'×)', ok: overvolt_ok }
        }),
        ...(T_de !== null && {
          deExcTimeConst: { value: T_de,                      unit: 's',  label: 'De-ikaz Zaman Sabiti T_de (Eq.14.14)' }
        }),

        // ── Referans değerleri (Li Tablo 4.1–4.2) ────
        phaseMarginRef:   { value: '≥' + phase_margin_min,   unit: '°',  label: 'Min. Faz Marjı (Li Tablo 4.1)' },
        gainMarginRef:    { value: '≥' + gain_margin_min,    unit: 'dB', label: 'Min. Kazanç Marjı (Li Tablo 4.1)' },
        gainRangeRef:     { value: '50–800',                  unit: 'p.u.', label: 'AVR Kazanç Aralığı (Li Tablo 4.2)' }
      },
      warnings: [
        !Ka_ieee  && 'AVR kazanci K_A='+Ka+' IEEE 421.5 tipik araliginin disinda (100-400)',
        !Ka_ok    && 'AVR kazanci K_A='+Ka+' Li Tablo 4.2 araliginin disinda (50-800)',
        Ucf !== null && !ceiling_ok && 'Tavan gerilimi '+Ucf+' p.u. < 1.8 p.u. (IEEE 421 min. onerisi)',
        HIR_ok === false && 'HIR kosulunu saglamayan sistem: Te='+Te+'s > 0.0333s',
        forcedTempRise !== null && forcedTempRise > 155 && 'F sinifi trafo icin maksimum sicaklik 155C asiliyor! Daha buyuk trafo secin.',
        V_overvolt !== null && !overvolt_ok && 'Rotor fazla gerilimi '+V_overvolt.toFixed(0)+'V, izin verilen siniri ('+rotorOvervoltPU+'×'+Vfd+'V='+(rotorOvervoltPU*Vfd)+'V) asiyor!'
      ].filter(Boolean)
    };

    res.json(results);
  } catch (err) { next(err); }
};

module.exports = { calcExcitation };
