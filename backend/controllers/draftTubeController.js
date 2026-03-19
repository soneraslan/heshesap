/**
 * Draft Tüp (Emme Borusu) Tasarım Kontrolcüsü
 * Kaynak: Handbook of Turbomachinery, Ch.15, s.899-902
 *         Murty yöntemi — Jagdish Lal [9] referanslı
 */

const calcDraftTube = (req, res, next) => {
  try {
    const {
      turbineType = 'francis',
      netHead,          // H (m)
      exitVelocity,     // Ve - türbin çıkış hızı (m/s)
      submergenceHs,    // Hs - kurulum yüksekliği (m)
      flowRate,         // Q (m³/s)
      runnerDiameter,   // D_runner (m)
      draftTubeType = 'straight'  // straight | hydracone | elbow | rect_elbow
    } = req.body;

    const H   = parseFloat(netHead);
    const Ve  = parseFloat(exitVelocity);
    const Hs  = parseFloat(submergenceHs);
    const Q   = parseFloat(flowRate);
    const D   = runnerDiameter ? parseFloat(runnerDiameter) : null;

    const g   = 9.81;
    const Pa  = 101325;   // Pa (atmosfer)
    const rho = 1000;     // kg/m³
    const Pv  = 2340;     // Pa (20°C buhar basıncı)

    // ── Draft tüp verimi (Kitap Eq.18) ──────────────────
    // Tip verimleri (s.901-902):
    const efficiencyMap = {
      straight:   0.85,  // düz konik (Francis düşük Ns için)
      hydracone:  0.85,  // Moody hydracone
      elbow:      0.60,  // dirsekli (yer kısıtı)
      rect_elbow: 0.60   // dikdörtgen çıkışlı dirsekli
    };
    const eta_dt = efficiencyMap[draftTubeType] || 0.85;

    // Tahliye kanalı çıkış hızı (Vt) — yaklaşık Vt = Ve/3
    const Vt = Ve / 3.0;

    // İdeal difüzyon kazancı
    const h_d_ideal = (Ve**2 - Vt**2) / (2 * g);

    // Gerçek difüzyon kazancı (Eq.18)
    const h_d_real  = eta_dt * h_d_ideal;
    const h_f       = h_d_ideal - h_d_real; // kayıp

    // Basınç kazancı — Eq.17
    // pe/γ = pa/γ - (Ve²-Vt²)/2g + (hf - Hs)
    const p_gain_m  = h_d_real - Hs;   // basınç kazancı (m su)

    // Türbin çıkışındaki basınç (Eq.17)
    const pe_over_g = (Pa/rho/g) - (Ve**2 - Vt**2)/(2*g) + (h_f - Hs);
    const p_exit_kPa = pe_over_g * rho * g / 1000;

    // Kavitasyon kontrolü (Eq.22)
    // σ = [(pa-pv)/γ - Hs] / H
    const sigma_dt  = ((Pa - Pv) / (rho * g) - Hs) / H;

    // ── Geometri kısıtları (s.902) ────────────────────
    // Difüzör yarı açısı < 5° (toplam < 10°)
    const divergeHalfAngle_max = 5.0; // derece

    // Uzunluk önerisi (düz tüp için L ≈ 3-5 × D_inlet)
    const D_inlet  = D || Math.sqrt(4 * Q / (Math.PI * Ve));
    const D_outlet = D_inlet * Math.sqrt(Ve / Vt);  // süreklilik
    const L_min    = 3.0 * D_inlet;
    const L_max    = 5.0 * D_inlet;

    // Maksimum difüzör açısına göre uzunluk
    const L_angle  = (D_outlet - D_inlet) / (2 * Math.tan(divergeHalfAngle_max * Math.PI / 180));

    // Önerilen uzunluk
    const L_recommended = Math.max(L_min, L_angle);

    // Enerji kurtarımı yüzdesi
    const exit_KE_ratio  = (Ve**2 / (2*g)) / H * 100;  // % net düşüden
    const recovered_pct  = eta_dt * exit_KE_ratio;

    const typeLabels = {
      straight:   'Düz Konik (Francis, Düşük Ns)',
      hydracone:  'Hydracone / Moody Borusu',
      elbow:      'Dirsekli Boru',
      rect_elbow: 'Dikdörtgen Çıkışlı Dirsekli'
    };

    const results = {
      success: true,
      module: 'draftTube',
      reference: 'Handbook of Turbomachinery, Ch.15, Murty (2003), s.899-902',
      inputs: req.body,
      results: {
        draftTubeType:   { value: typeLabels[draftTubeType], unit: '',   label: 'Draft Tüp Tipi' },
        dtEfficiency:    { value: +(eta_dt*100).toFixed(0),  unit: '%',  label: 'Draft Tüp Verimi η_dt' },
        idealDiffusion:  { value: +h_d_ideal.toFixed(3),    unit: 'm',  label: 'İdeal Difüzyon Kazancı h_d' },
        realDiffusion:   { value: +h_d_real.toFixed(3),     unit: 'm',  label: 'Gerçek Difüzyon Kazancı' },
        headLoss:        { value: +h_f.toFixed(3),          unit: 'm',  label: 'Draft Tüp Kayıpları h_f' },
        exitPressure:    { value: +p_exit_kPa.toFixed(2),   unit: 'kPa',label: 'Türbin Çıkış Basıncı p_e',
                          ok: p_exit_kPa > Pv/1000 },
        sigmaDT:         { value: +sigma_dt.toFixed(4),     unit: '',   label: 'Kavitasyon σ (Draft Tüp)',
                          ok: sigma_dt > 0 },
        inletDiameter:   { value: +D_inlet.toFixed(4),      unit: 'm',  label: 'Giriş Çapı D_e (≈ Runner çapı)' },
        outletDiameter:  { value: +D_outlet.toFixed(4),     unit: 'm',  label: 'Çıkış Çapı D_t' },
        lengthMin:       { value: +L_min.toFixed(3),        unit: 'm',  label: 'Min. Uzunluk (3×D_e)' },
        lengthAngle:     { value: +L_angle.toFixed(3),      unit: 'm',  label: 'Açı Kısıtı Uzunluğu (<10° şartı)' },
        lengthRecommended:{ value: +L_recommended.toFixed(3),unit: 'm', label: 'Önerilen Uzunluk' },
        exitKEpercent:   { value: +exit_KE_ratio.toFixed(1),unit: '%',  label: 'Çıkış Kinetik Enerjisi (% H)' },
        energyRecovered: { value: +recovered_pct.toFixed(1),unit: '%',  label: 'Kurtarılan Enerji (% H)' }
      },
      warnings: [
        p_exit_kPa <= Pv/1000 && 'Turbin cikisinda kavitasyon riski! Basinc buhar basincinin altina dustu.',
        sigma_dt < 0           && 'Draft tup sigma < 0: Kurulum yuksekligi cok fazla, kavitasyon olusabilir.',
        exit_KE_ratio > 45     && 'Cikis kinetik enerjisi cok yuksek (>45% H). Draft tup olmadan buyuk kayip olurdu.',
        eta_dt < 0.70          && 'Secilen draft tup tipi dusuk verimli. Duz konik veya hydracone onerilir.'
      ].filter(Boolean)
    };

    res.json(results);
  } catch (err) { next(err); }
};

module.exports = { calcDraftTube };
