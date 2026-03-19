import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculateExcitation } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

export default function ExcitationPage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      excitationType: 'static', vMaxPU: 7.3, vMinPU: -6.0, avrGain: 200,
      safetyFactor: 1.25, trafoEfficiency: 98, powerFactor: 0.85,
      forcedExcitationPU: 2.0, thyristorBridges: 4, currentMarginFactor: 2.0,
      coolingType: 'AF', rotorOvervoltPU: 4.0,
      thyristorGain: 4.2, detectionTimeConst: 0.02, cutoffFreqRad: 6.0
    }
  });
  const excType = watch('excitationType');

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const res = await calculateExcitation(data);
      setResults(res);
      toast.success('Hesaplama tamamlandi');
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <h2>İkaz Sistemi Tasarım Modülü</h2>
        <p>Li Jicheng (2019) Ch.4–14 + IEEE 421.5 — AVR, trafo, tiristor, de-ikaz kapsamlı analizi</p>
      </div>
      <ModuleHeader
        icon={
          <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
            <rect x="8" y="14" width="12" height="16" rx="2" stroke="#854F0B" strokeWidth="1.4" fill="none"/>
            <rect x="24" y="14" width="12" height="16" rx="2" stroke="#854F0B" strokeWidth="1.4" fill="none"/>
            <line x1="14" y1="14" x2="14" y2="8" stroke="#854F0B" strokeWidth="1.4" strokeLinecap="round"/>
            <line x1="30" y1="14" x2="30" y2="8" stroke="#854F0B" strokeWidth="1.4" strokeLinecap="round"/>
            <line x1="10" y1="8" x2="34" y2="8" stroke="#854F0B" strokeWidth="1.4" strokeLinecap="round"/>
            <line x1="14" y1="30" x2="14" y2="36" stroke="#854F0B" strokeWidth="1.4" strokeLinecap="round"/>
            <line x1="30" y1="30" x2="30" y2="36" stroke="#854F0B" strokeWidth="1.4" strokeLinecap="round"/>
            <line x1="10" y1="36" x2="34" y2="36" stroke="#854F0B" strokeWidth="1.4" strokeLinecap="round"/>
            <path d="M10 21 L12 18 L14 24 L16 18 L18 24 L20 18 L22 21" stroke="#EF9F27" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M26 21 L28 18 L30 24 L32 18 L34 24 L36 18 L38 21" stroke="#EF9F27" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        }
        color="#FAEEDA"
        title="İkaz Sistemi Hesap Motoru"
        description="Li Jicheng (Wiley 2019) referanslı kapsamlı tasarım: AVR PI parametre ayarı (Eq.5.42), tavan gerilimi faktörü, VRR/HIR analizi, tiristor seçimi, trafo ısınma kontrolü ve de-ikaz süresi."
        badges={[{label:'Li Jicheng 2019',color:'amber'},{label:'IEEE 421.5',color:'amber'},{label:'PI AVR',color:'amber'},{label:'HIR',color:'amber'},{label:'Ch.4-14',color:'amber'}]}
      />

      <form onSubmit={handleSubmit(onSubmit)}>

        {/* Bölüm 1: Generatör */}
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">1</span>Generatör Referans Değerleri</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Nominal Güç S<sub>n</sub> (MVA)</label>
              <input className={`field-input ${errors.ratedPower ? 'error' : ''}`} type="number" step="0.5" placeholder="ör. 50"
                {...register('ratedPower', { required: true })} />
              {errors.ratedPower && <span className="field-error">Zorunlu alan</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Nominal Gerilim U<sub>n</sub> (kV)</label>
              <input className="field-input" type="number" step="0.1" placeholder="ör. 10.5" {...register('ratedVoltage')} />
            </div>
            <div className="field-group">
              <label className="field-label">Alan Akımı I<sub>fd</sub> (A) — Nominal Yük</label>
              <input className={`field-input ${errors.fieldCurrent ? 'error' : ''}`} type="number" step="1" placeholder="ör. 850"
                {...register('fieldCurrent', { required: true })} />
              {errors.fieldCurrent && <span className="field-error">Zorunlu alan</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Alan Gerilimi V<sub>fd</sub> (V) — Nominal Yük</label>
              <input className={`field-input ${errors.fieldVoltage ? 'error' : ''}`} type="number" step="1" placeholder="ör. 280"
                {...register('fieldVoltage', { required: true })} />
              {errors.fieldVoltage && <span className="field-error">Zorunlu alan</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Generatör Geçici Zaman Sabiti T'<sub>do</sub> (s)</label>
              <input className="field-input" type="number" step="0.1" placeholder="ör. 5.2"
                {...register('generatorTimeConst')} />
              <span className="field-hint">Li Eq.5.42 için gerekli (tipik: 4–8s)</span>
            </div>
            <div className="field-group">
              <label className="field-label">Güç Faktörü cos φ</label>
              <input className="field-input" type="number" step="0.01" min="0.7" max="1.0" {...register('powerFactor')} />
            </div>
          </div>
        </div>

        {/* Bölüm 2: İkaz Tipi ve IEEE Sınırları */}
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">2</span>İkaz Tipi ve IEEE 421.5 Sınır Değerleri</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">İkaz Tipi</label>
              <select className="field-select" {...register('excitationType')}>
                <option value="static">Statik Tiristor (ST1A) — Inherent HIR</option>
                <option value="brushless">Fırçasız Döner (AC1A)</option>
                <option value="dc">DC İkazlı (DC1A)</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">V<sub>max</sub> (p.u.)</label>
              <input className="field-input" type="number" step="0.1" min="1" max="15" {...register('vMaxPU')} />
              <span className="field-hint">IEEE 421 tipik: 5–8 p.u.</span>
            </div>
            <div className="field-group">
              <label className="field-label">V<sub>min</sub> (p.u.)</label>
              <input className="field-input" type="number" step="0.1" max="0" {...register('vMinPU')} />
            </div>
            <div className="field-group">
              <label className="field-label">AVR Kazancı K<sub>A</sub></label>
              <input className="field-input" type="number" step="1" min="1" max="1000" {...register('avrGain')} />
              <span className="field-hint">Li Tablo 4.2: 50–800 p.u.</span>
            </div>
          </div>
        </div>

        {/* Bölüm 3: Li Ch.4 - Tavan Gerilimi & VRR */}
        <div className="form-section">
          <div className="form-section-title">
            <span className="step-num">3</span>
            Tavan Gerilimi ve Gerilim Cevap Oranı (Li Ch.4 — Opsiyonel)
          </div>
          <div style={{ fontSize: 12, color: 'var(--gray-600)', marginBottom: 12, lineHeight: 1.6 }}>
            Li Jicheng Ch.4.3.1 yöntemi: VRR (Gerilim Cevap Oranı) ve HIR (Yüksek Başlangıç Cevabı) analizi.
            Thyristor statik sistemler inherent HIR'dir (T_e ≤ 0.0333s).
          </div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Tavan Gerilimi Faktörü U<sub>fc</sub>/U<sub>f1</sub> (p.u.)</label>
              <input className="field-input" type="number" step="0.05" placeholder="ör. 2.0"
                {...register('ceilingVoltagePU')} />
              <span className="field-hint">Statik tiristör ≥1.8 p.u., IEEE 421 min ≥1.6 p.u.</span>
            </div>
            <div className="field-group">
              <label className="field-label">İkaz Sistemi Zaman Sabiti T<sub>e</sub> (s)</label>
              <input className="field-input" type="number" step="0.001" placeholder="ör. 0.05"
                {...register('exciterTimeConst')} />
              <span className="field-hint">HIR koşulu: T_e ≤ 0.0333s (Li s.116)</span>
            </div>
            <div className="field-group">
              <label className="field-label">Tiristor Doğrultucu Kazancı K<sub>M</sub></label>
              <input className="field-input" type="number" step="0.1" {...register('thyristorGain')} />
              <span className="field-hint">Statik tiristör tipik: 4.2 (Li s.153)</span>
            </div>
            <div className="field-group">
              <label className="field-label">Kesim Frekansı ω<sub>c</sub> (rad/s)</label>
              <input className="field-input" type="number" step="0.5" {...register('cutoffFreqRad')} />
              <span className="field-hint">PSS kullanılıyorsa ω_c &lt; 10 rad/s (Li s.153)</span>
            </div>
          </div>
        </div>

        {/* Bölüm 4: İkaz Trafosu */}
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">4</span>İkaz Transformatörü (Li Ch.12)</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Primer Gerilim (kV)</label>
              <input className="field-input" type="number" step="0.1" placeholder="ör. 10.5" {...register('trafoV1')} />
            </div>
            <div className="field-group">
              <label className="field-label">Sekonder Gerilim (V)</label>
              <input className="field-input" type="number" step="1" placeholder="ör. 400" {...register('trafoV2')} />
            </div>
            <div className="field-group">
              <label className="field-label">Güvenlik Katsayısı k<sub>s</sub></label>
              <input className="field-input" type="number" step="0.05" min="1.0" max="2.0" {...register('safetyFactor')} />
            </div>
            <div className="field-group">
              <label className="field-label">Trafo Verimi η (%)</label>
              <input className="field-input" type="number" step="0.1" min="90" max="99.9" {...register('trafoEfficiency')} />
            </div>
            <div className="field-group">
              <label className="field-label">Zorunlu İkaz Katı K<sub>fe</sub></label>
              <input className="field-input" type="number" step="0.1" min="1.0" max="5.0" {...register('forcedExcitationPU')} />
              <span className="field-hint">Tipik 2×nominal (Li Ch.12 Eq.12.3)</span>
            </div>
          </div>
        </div>

        {/* Bölüm 5: Tiristor */}
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">5</span>Tiristor Köprü Seçimi (Li Ch.13 + Ch.15 Xiangjiaba)</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Paralel Köprü Sayısı n<sub>b</sub></label>
              <input className="field-input" type="number" step="1" min="2" max="8" {...register('thyristorBridges')} />
              <span className="field-hint">N-1 prensibi: min. 4 köprü (Li Ch.15 s.523)</span>
            </div>
            <div className="field-group">
              <label className="field-label">Akım Güvenlik Katsayısı K<sub>i</sub></label>
              <input className="field-input" type="number" step="0.1" min="1.5" max="3.0" {...register('currentMarginFactor')} />
              <span className="field-hint">Tipik K_i = 2.0 (Li s.523)</span>
            </div>
            <div className="field-group">
              <label className="field-label">Soğutma Tipi</label>
              <select className="field-select" {...register('coolingType')}>
                <option value="AF">AF — Zorlanmış Hava (200–2000A)</option>
                <option value="AN">AN — Doğal Konveksiyon (&lt;200A)</option>
                <option value="HP">Isı Borulu (&gt;2000A)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bölüm 6: De-ikaz (Opsiyonel) */}
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">6</span>De-ikaz Sistemi (Li Ch.14 — Opsiyonel)</div>
          <div style={{ fontSize: 12, color: 'var(--gray-600)', marginBottom: 12 }}>
            Lineer direnç de-ikaz: R = 2–3 × R_f, rotor fazla gerilimi ≤ 4–5 × V_fd_rated (Li s.447)
          </div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Söndürme Direnci R (Ω)</label>
              <input className="field-input" type="number" step="0.001" placeholder="ör. 0.8" {...register('deExcitationResist')} />
            </div>
            <div className="field-group">
              <label className="field-label">Maks. Rotor Fazla Gerilimi (× V<sub>fd</sub>)</label>
              <input className="field-input" type="number" step="0.5" min="2" max="6" {...register('rotorOvervoltPU')} />
              <span className="field-hint">Sınır: ≤ 4–5 × V_fd (Li s.447)</span>
            </div>
          </div>
        </div>

        <div className="action-row">
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading && <span className="spinner" />}
            {loading ? 'Hesaplaniyor...' : 'Hesapla →'}
          </button>
          <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>
            Kaynak: Li Jicheng — Design and Application of Modern Synchronous Generator Excitation Systems (Wiley, 2019)
          </span>
        </div>
      </form>

      <ResultsPanel results={results} moduleName="İkaz Sistemi" projectName={projectName} />
    </div>
  );
}
