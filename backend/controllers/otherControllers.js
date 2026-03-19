/**
 * Güç Transformatörü Hesap Kontrolcüsü
 * Standart: IEC 60076
 */
const calcTransformer = (req, res, next) => {
  try {
    const {
      ratedPower, hvVoltage, lvVoltage, frequency = 50,
      shortCircuitImpedance = 12, noLoadLoss, loadLoss,
      vectorGroup = 'YNd11', coolingType = 'ONAN',
      loadFactor = 0.85, altitude = 500, ambientTemp = 30
    } = req.body;

    const Sn  = parseFloat(ratedPower);
    const U1  = parseFloat(hvVoltage);
    const U2  = parseFloat(lvVoltage);
    const uk  = parseFloat(shortCircuitImpedance) / 100;
    const P0  = noLoadLoss  ? parseFloat(noLoadLoss)  : null;
    const Pk  = loadLoss    ? parseFloat(loadLoss)    : null;
    const lf  = parseFloat(loadFactor);
    const alt = parseFloat(altitude);
    const T   = parseFloat(ambientTemp);

    const I_n1 = (Sn * 1e6) / (Math.sqrt(3) * U1 * 1e3);
    const I_n2 = (Sn * 1e6) / (Math.sqrt(3) * U2 * 1e3);
    const Zk   = uk * U1 * U1 * 1e6 / (Sn * 1e6);
    const ratio = +(U1 / U2).toFixed(4);

    // Verim (yük altında)
    let efficiency = null;
    if (P0 !== null && Pk !== null) {
      efficiency = +((lf * Sn * 1e3) / (lf * Sn * 1e3 + P0 + lf * lf * Pk) * 100).toFixed(3);
    }

    // Rakım derating (IEC 60076-1: her 500m için %0.4 soğutma azalması)
    const derating_factor = alt > 1000 ? +(1 - (alt - 1000) * 0.0004 * 2).toFixed(4) : 1.0;
    const effective_power = +(Sn * derating_factor).toFixed(3);

    // Sıcaklık etkisi (>20°C için %0.4/°C)
    const temp_extra = T > 20 ? +((T - 20) * 0.4).toFixed(2) : 0;

    const results = {
      success: true, module: 'transformer', inputs: req.body,
      results: {
        hvCurrent:       { value: +I_n1.toFixed(2), unit: 'A',  label: 'YG Nominal Akım I_n1' },
        lvCurrent:       { value: +I_n2.toFixed(2), unit: 'A',  label: 'AG Nominal Akım I_n2' },
        voltageRatio:    { value: ratio,             unit: ':1', label: 'Çeviri Oranı' },
        impedanceOhm:    { value: +Zk.toFixed(4),   unit: 'Ω',  label: 'Empedans Z_k (YG tarafı)' },
        ...(efficiency !== null && { loadEfficiency: { value: efficiency, unit: '%', label: `Yük Verimi (β=${lf})`, ok: efficiency >= 99 } }),
        deratingFactor:  { value: derating_factor,  unit: '',   label: 'Rakım Derating', ok: derating_factor === 1.0 },
        effectivePower:  { value: effective_power,  unit: 'MVA', label: 'Efektif Güç (Rakım düzeltmeli)' },
        tempCorrection:  { value: temp_extra,        unit: '°C', label: 'Sıcaklık Ekstra Isınma', ok: T <= 30 }
      },
      warnings: [
        derating_factor < 1.0 && `Rakım ${alt}m — güç kapasitesi %${((1-derating_factor)*100).toFixed(1)} azalır`,
        T > 30 && `Ortam sıcaklığı ${T}°C yüksek — ek soğutma gerekebilir`
      ].filter(Boolean)
    };
    res.json(results);
  } catch (err) { next(err); }
};

/**
 * İzolasyon Koordinasyonu Hesap Kontrolcüsü
 * Standart: IEC 60071
 */
const calcInsulation = (req, res, next) => {
  try {
    const {
      systemVoltage, maxVoltage, systemType = 'eff',
      altitude = 500, insulationClass = 'I',
      overvoltageK = 1.4, coordK = 1.25, safetyK = 1.15
    } = req.body;

    const Un  = parseFloat(systemVoltage);
    const Um  = maxVoltage ? parseFloat(maxVoltage) : Un * 1.1;
    const alt = parseFloat(altitude);
    const kf  = parseFloat(overvoltageK);
    const kc  = parseFloat(coordK);
    const ks  = parseFloat(safetyK);

    // Topraklama faktörü
    const earthFactors = { eff: 1.0, res: 1.35, iso: 1.73 };
    const k_earth = earthFactors[systemType];
    const U_tov   = +(Um * k_earth).toFixed(2);

    // Faz-toprak gerilimi (tepe)
    const U_peak_phase = +(Um * Math.sqrt(2) / Math.sqrt(3)).toFixed(2);

    // BIL (1.2/50 μs)
    const BIL = Math.round(kf * kc * ks * Um * 7.8);

    // SIL (250/2500 μs) — sadece ≥200kV
    const SIL = Un >= 200 ? Math.round(kf * kc * ks * Um * 3.5) : null;

    // Parafudr koruma seviyesi (BIL × 0.80)
    const surgePL = Math.round(BIL * 0.80);

    // Hava boşlukları (IEC 60071-2 Tablo)
    const gap_ff = +(BIL / 500).toFixed(3); // faz-faz (m)
    const gap_fg = +(BIL / 700).toFixed(3); // faz-toprak (m)

    // Rakım düzeltmesi (>1000m: her 100m için %1 artış)
    const alt_factor = alt > 1000 ? +(1 + (alt - 1000) * 0.001).toFixed(4) : 1.0;
    const BIL_corrected = alt > 1000 ? Math.round(BIL * alt_factor) : BIL;

    const results = {
      success: true, module: 'insulation', inputs: req.body,
      results: {
        peakPhaseVoltage: { value: U_peak_phase, unit: 'kV',  label: 'Faz-Toprak Tepe Gerilimi' },
        tovVoltage:       { value: U_tov,        unit: 'kV',  label: 'TOV Gerilimi' },
        bil:              { value: BIL,          unit: 'kV',  label: 'BIL (1.2/50 μs)' },
        ...(SIL && { sil: { value: SIL, unit: 'kV', label: 'SIL (250/2500 μs)' } }),
        surgeProtLevel:   { value: surgePL,      unit: 'kV',  label: 'Parafudr Koruma Seviyesi' },
        phasePhaseGap:    { value: gap_ff,       unit: 'm',   label: 'Min. Faz-Faz Boşluk' },
        phaseGroundGap:   { value: gap_fg,       unit: 'm',   label: 'Min. Faz-Toprak Boşluk' },
        altitudeFactor:   { value: alt_factor,   unit: '',    label: 'Rakım Düzeltme Faktörü', ok: alt_factor === 1.0 },
        bilCorrected:     { value: BIL_corrected,unit: 'kV',  label: 'Düzeltilmiş BIL' }
      },
      warnings: [
        alt > 1000 && `Rakım ${alt}m — BIL ${BIL}kV'dan ${BIL_corrected}kV'a artırılmalıdır`
      ].filter(Boolean)
    };
    res.json(results);
  } catch (err) { next(err); }
};

/**
 * Yardımcı Servis Sistemi
 * Standart: IEC 60364
 */
const calcAuxiliary = (req, res, next) => {
  try {
    const {
      plantPowerMW, auxRatioPercent = 1.5, demandFactor = 0.75,
      acVoltage = 400, dcVoltage = 110, dcLoad, backupHours = 8,
      batteryCells = 55
    } = req.body;

    const Pmw  = parseFloat(plantPowerMW);
    const rat  = parseFloat(auxRatioPercent) / 100;
    const kd   = parseFloat(demandFactor);
    const Vac  = parseFloat(acVoltage);
    const Vdc  = parseFloat(dcVoltage);
    const Idc  = dcLoad ? parseFloat(dcLoad) : null;
    const bkh  = parseFloat(backupHours);
    const ncell= parseInt(batteryCells);

    const P_aux  = Pmw * rat;              // MW
    const P_dem  = P_aux * kd;             // MW talep
    const I_ac   = (P_aux * 1e6) / (Math.sqrt(3) * Vac); // A
    // Kablo kesiti (4 A/mm² akım yoğunluğu)
    const cable_S = Math.ceil(I_ac / 4) * 4; // mm²

    // DC / Akü
    const bat_Ah = Idc ? +(Idc * bkh * 1.25 / 0.8).toFixed(0) : null;
    const bat_V  = ncell * 2.0; // Her hücre 2V (kurşun-asit)
    const ups_kW = (Idc && Vdc) ? +(Idc * Vdc / 1000).toFixed(3) : null;
    const real_backup = (Idc && bat_Ah) ? +(bat_Ah * 0.8 / Idc).toFixed(2) : null;

    const results = {
      success: true, module: 'auxiliary', inputs: req.body,
      results: {
        auxPower:      { value: +P_aux.toFixed(4),  unit: 'MW',   label: `İhtiyaç Gücü (${(rat*100).toFixed(1)}%)` },
        demandPower:   { value: +P_dem.toFixed(4),  unit: 'MW',   label: `Talep Gücü (k_d=${kd})` },
        acCurrent:     { value: +I_ac.toFixed(2),   unit: 'A',    label: `AC İhtiyaç Akımı (${Vac}V)` },
        cableSection:  { value: cable_S,            unit: 'mm²',  label: 'Önerilen Kablo Kesiti' },
        ...(ups_kW   && { upsCapacity:  { value: ups_kW,   unit: 'kW',   label: `UPS Kapasitesi (${Vdc}V DC)` } }),
        ...(bat_Ah   && { batteryAh:    { value: bat_Ah,   unit: 'Ah',   label: `Akü Kapasitesi (${bkh}h)` } }),
        batteryVoltage:{ value: +bat_V.toFixed(1),  unit: 'V',    label: `Akü Banka Gerilimi (${ncell} hücre)` },
        ...(real_backup && { realBackup: { value: real_backup, unit: 'saat', label: 'Gerçek Yedekleme Süresi' } })
      },
      warnings: [
        rat > 0.025 && `İhtiyaç gücü oranı %${(rat*100).toFixed(1)} yüksek (tipik HES: %0.8–2.5)`,
        real_backup && real_backup < bkh && `Akü yedekleme ${real_backup}h < hedef ${bkh}h — kapasite artırın`
      ].filter(Boolean)
    };
    res.json(results);
  } catch (err) { next(err); }
};

/**
 * Hız Regülatörü (Governor) PID Hesap Kontrolcüsü
 * Standart: IEC 61362 / IEEE 1207
 */
const calcGovernor = (req, res, next) => {
  try {
    const {
      turbinePowerMW, waterStartingTime, inertiaConstant,
      mechanicalStartTime, permanentDroop = 4.0, transientDroop = 25,
      resetTime = 5.0, turbineType = 'francis',
      pipeLength, pipeDiameter, designFlow, netHead
    } = req.body;

    const Pn  = parseFloat(turbinePowerMW);
    const Tw  = parseFloat(waterStartingTime);
    const H   = parseFloat(inertiaConstant);
    const Tm  = parseFloat(mechanicalStartTime);
    const bp  = parseFloat(permanentDroop) / 100;
    const bt  = parseFloat(transientDroop) / 100;
    const Tr  = parseFloat(resetTime);

    // PID kazançları (Kundur - Power System Stability yöntemi)
    const Kp = Tm / (bp * (Tw + Tr));
    const Ki = Tm / (bp * Tr * Tw);
    const Kd = (bt - bp) * Tr / bp;

    // Stabilite kriteri (Tw/2H < 0.3 stabil)
    const stability_ratio = Tw / (2 * H);
    const is_stable       = stability_ratio < 0.3;

    // Optimum Tr önerisi (Stein yöntemi)
    const Tr_opt = 2.0 * Tw;

    // Su darbesi analizi (boru hattı verilmişse)
    let Tw_calc = null;
    if (pipeLength && pipeDiameter && designFlow && netHead) {
      const L  = parseFloat(pipeLength);
      const D  = parseFloat(pipeDiameter);
      const Q  = parseFloat(designFlow);
      const Hn = parseFloat(netHead);
      const A  = Math.PI * D * D / 4;
      const V  = Q / A; // ortalama hız
      Tw_calc = +(L * V / (9.81 * Hn)).toFixed(3);
    }

    const bp_ok = bp >= 0.02 && bp <= 0.06;

    const results = {
      success: true, module: 'governor', inputs: req.body,
      results: {
        kp:              { value: +Kp.toFixed(4), unit: '',   label: 'Oransal Kazanç K_p' },
        ki:              { value: +Ki.toFixed(4), unit: '1/s',label: 'İntegral Kazanç K_i' },
        kd:              { value: +Kd.toFixed(4), unit: 's',  label: 'Türev Kazanç K_d' },
        stabilityRatio:  { value: +stability_ratio.toFixed(4), unit: 'T_w/2H', label: 'Stabilite Oranı', ok: is_stable },
        permanentDroop:  { value: +(bp*100).toFixed(2), unit: '%', label: 'Kalıcı Düşüm b_p', ok: bp_ok },
        transientDroop:  { value: +(bt*100).toFixed(2), unit: '%', label: 'Geçici Düşüm b_t' },
        optimalTr:       { value: +Tr_opt.toFixed(2), unit: 's', label: 'Önerilen Sıfırlama Süresi T_r' },
        overshootEst:    { value: +(bt*100).toFixed(1), unit: '%', label: 'Tahmini Overshoot', ok: bt <= 0.40 },
        ...(Tw_calc && { twCalculated: { value: Tw_calc, unit: 's', label: 'Boru Hattından Hesaplanan T_w',
          ok: Math.abs(Tw_calc - Tw) < 0.3 } })
      },
      warnings: [
        !is_stable && `Stabilite oranı T_w/2H=${stability_ratio.toFixed(3)} > 0.3 — sistem stabil olmayabilir`,
        !bp_ok && `Kalıcı düşüm b_p=%${(bp*100).toFixed(1)} tipik aralık dışında (%2–6)`,
        Tw_calc && Math.abs(Tw_calc - Tw) >= 0.3 && `Boru hattından hesaplanan T_w=${Tw_calc}s, girilen değerden (${Tw}s) farklı`
      ].filter(Boolean)
    };
    res.json(results);
  } catch (err) { next(err); }
};

module.exports = { calcTransformer, calcInsulation, calcAuxiliary, calcGovernor };
