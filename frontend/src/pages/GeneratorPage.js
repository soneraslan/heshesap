import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculateGenerator } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

const GenIcon = () => (
  <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
    <circle cx="22" cy="22" r="12" stroke="#0F6E56" strokeWidth="1.6" fill="none"/>
    <circle cx="22" cy="22" r="6" stroke="#0F6E56" strokeWidth="1.2" fill="none" strokeDasharray="3 2"/>
    <circle cx="22" cy="22" r="2" fill="#085041"/>
    <line x1="10" y1="22" x2="6"  y2="22" stroke="#0F6E56" strokeWidth="1.6" strokeLinecap="round"/>
    <line x1="34" y1="22" x2="38" y2="22" stroke="#0F6E56" strokeWidth="1.6" strokeLinecap="round"/>
    <line x1="22" y1="10" x2="22" y2="6"  stroke="#0F6E56" strokeWidth="1.6" strokeLinecap="round"/>
    <line x1="22" y1="34" x2="22" y2="38" stroke="#0F6E56" strokeWidth="1.6" strokeLinecap="round"/>
    <rect x="4"  y="20" width="4" height="4" rx="1" fill="#0F6E56"/>
    <rect x="36" y="20" width="4" height="4" rx="1" fill="#0F6E56"/>
    <rect x="20" y="4"  width="4" height="4" rx="1" fill="#0F6E56"/>
    <rect x="20" y="36" width="4" height="4" rx="1" fill="#0F6E56"/>
  </svg>
);

export default function GeneratorPage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      powerFactor: 0.85, frequency: 50, poles: 12, efficiency: 98.5,
      coolingType: 'air', insulationClass: 'F',
      carterCoeff: 1.08, satCoeff: 0.10,
      airgapFluxDensity: 0.92, statorYokeFluxDensity: 1.3, toothFluxDensity: 1.8
    }
  });

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const res = await calculateGenerator(data);
      setResults(res);
      toast.success('Hesaplama tamamlandi');
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Senkron Generatör Tasarım Modülü</h2>
        <p>Boldea SG2 (2016) Ch.7 + Pyrhönen DREM (2009) + IEC 60034 — Geometri, reaktans ve kayıp analizi</p>
      </div>
      <ModuleHeader icon={<GenIcon />} color="#E1F5EE" title="Senkron Generatör Hesap Motoru"
        description="Boldea Ch.7 yöntemiyle: sarım faktörü, hava aralığı (Eq.7.67), stator geometrisi (Eq.7.75–7.77), kutup ayakkabısı (Eq.7.79), demir/bakır kayıpları (Eq.7.209, 7.215), senkron reaktans Xd/Xq (SG1 Eq.4.49–4.52). DREM Tablo 6.1–6.2 ile akı ve akım yoğunluğu denetimi."
        badges={[{label:'Boldea SG2 Ch.7',color:'teal'},{label:'Pyrhönen DREM',color:'teal'},{label:'IEC 60034',color:'teal'},{label:'Xd/Xq/SCR',color:'teal'}]}
      />

      <form onSubmit={handleSubmit(onSubmit)}>

        {/* Bölüm 1: Nominal değerler */}
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">1</span>Nominal Elektriksel Parametreler</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Nominal Güç S<sub>n</sub> (MVA)</label>
              <input className={`field-input ${errors.ratedPower ? 'error' : ''}`} type="number" step="0.5" placeholder="ör. 50"
                {...register('ratedPower', { required: true, min: 0.1 })} />
              {errors.ratedPower && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Nominal Gerilim U<sub>n</sub> (kV)</label>
              <input className={`field-input ${errors.ratedVoltage ? 'error' : ''}`} type="number" step="0.1" placeholder="ör. 10.5"
                {...register('ratedVoltage', { required: true })} />
              {errors.ratedVoltage && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Güç Faktörü cos φ</label>
              <input className="field-input" type="number" step="0.01" min="0.7" max="1.0" {...register('powerFactor')} />
            </div>
            <div className="field-group">
              <label className="field-label">Frekans (Hz)</label>
              <select className="field-select" {...register('frequency')}>
                <option value="50">50 Hz</option><option value="60">60 Hz</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Pol Sayısı 2p</label>
              <input className="field-input" type="number" step="2" min="2" max="96" {...register('poles', { required: true })} />
              <span className="field-hint">Çift sayı — senkron hızı belirler</span>
            </div>
            <div className="field-group">
              <label className="field-label">Soğutma Tipi</label>
              <select className="field-select" {...register('coolingType')}>
                <option value="air">Hava — A (IC01) | J: 3–6 A/mm²</option>
                <option value="hydrogen">Hidrojen | J: 4–7 A/mm²</option>
                <option value="water">Su — Doğrudan | J: 7–10 A/mm²</option>
              </select>
              <span className="field-hint">DREM Tablo 6.2</span>
            </div>
            <div className="field-group">
              <label className="field-label">Yalıtım Sınıfı</label>
              <select className="field-select" {...register('insulationClass')}>
                <option value="F">F — 155°C</option><option value="H">H — 180°C</option><option value="B">B — 130°C</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Verim η (%)</label>
              <input className="field-input" type="number" step="0.1" min="90" max="99.9" {...register('efficiency')} />
            </div>
          </div>
        </div>

        {/* Bölüm 2: Tasarım Akı Yoğunlukları */}
        <div className="form-section">
          <div className="form-section-title">
            <span className="step-num">2</span>Tasarım Akı Yoğunlukları (DREM Tablo 6.1)
          </div>
          <div style={{ fontSize: 12, color: 'var(--gray-600)', marginBottom: 12, lineHeight: 1.7 }}>
            Pyrhönen vd. DREM (2009) Tablo 6.1 izin verilen değerler: Hava aralığı 0.85–1.05T, Stator dişi 1.6–2.0T, Stator boyunduruğu 1.0–1.5T
          </div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Hava Aralığı B<sub>g1</sub> (T)</label>
              <input className="field-input" type="number" step="0.01" min="0.5" max="1.2" {...register('airgapFluxDensity')} />
              <span className="field-hint">DREM: 0.85–1.05 T (salient-pole)</span>
            </div>
            <div className="field-group">
              <label className="field-label">Stator Dişi B<sub>t1</sub> (T)</label>
              <input className="field-input" type="number" step="0.01" min="1.0" max="2.2" {...register('toothFluxDensity')} />
              <span className="field-hint">DREM: 1.6–2.0 T</span>
            </div>
            <div className="field-group">
              <label className="field-label">Stator Boyunduruğu B<sub>y1</sub> (T)</label>
              <input className="field-input" type="number" step="0.01" min="0.8" max="2.0" {...register('statorYokeFluxDensity')} />
              <span className="field-hint">DREM: 1.0–1.5 T</span>
            </div>
            <div className="field-group">
              <label className="field-label">Carter Katsayısı K<sub>C</sub></label>
              <input className="field-input" type="number" step="0.01" min="1.0" max="1.3" {...register('carterCoeff')} />
              <span className="field-hint">DREM Ch.3: tipik 1.05–1.15</span>
            </div>
            <div className="field-group">
              <label className="field-label">Doyma Katsayısı K<sub>sd</sub></label>
              <input className="field-input" type="number" step="0.01" min="0" max="0.4" {...register('satCoeff')} />
              <span className="field-hint">SG2: tipik &lt;0.25</span>
            </div>
            <div className="field-group">
              <label className="field-label">Kısa Devre Oranı SCR</label>
              <input className="field-input" type="number" step="0.05" min="0.3" max="1.2" placeholder="ör. 0.6" {...register('SCR')} />
              <span className="field-hint">HES generatörü tipik: 0.5–0.8 (SG2 s.335)</span>
            </div>
          </div>
        </div>

        {/* Bölüm 3: Stator Geometrisi */}
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">3</span>Stator Geometrisi (Opsiyonel — SG2 Ch.7)</div>
          <div style={{ fontSize: 12, color: 'var(--gray-600)', marginBottom: 12 }}>
            Girilirse hava aralığı, diş/boyunduruk geometrisi, kutup adımı ve reaktans hesaplanır. N_s = 2p × q × 3 koşulunu sağlayın.
          </div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Stator İç Çapı D<sub>i</sub> (mm)</label>
              <input className="field-input" type="number" step="10" placeholder="ör. 3200" {...register('statorDiameter')} />
              <span className="field-hint">Üst sınır: SG2 Eq.7.12 otomatik hesaplanır</span>
            </div>
            <div className="field-group">
              <label className="field-label">Aktif Uzunluk l (mm)</label>
              <input className="field-input" type="number" step="10" placeholder="ör. 800" {...register('activeLength')} />
            </div>
            <div className="field-group">
              <label className="field-label">Stator Oluk Sayısı N<sub>s</sub></label>
              <input className="field-input" type="number" step="6" placeholder="ör. 144" {...register('slotCount')} />
              <span className="field-hint">SG2 Eq.7.20: N_s = 2p × q × 3</span>
            </div>
            <div className="field-group">
              <label className="field-label">İletken Kesiti A<sub>c</sub> (mm²)</label>
              <input className="field-input" type="number" step="1" placeholder="ör. 120" {...register('conductorArea')} />
              <span className="field-hint">Akım yoğunluğu için (DREM Tab.6.2)</span>
            </div>
          </div>
        </div>

        <div className="action-row">
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading && <span className="spinner" />}
            {loading ? 'Hesaplaniyor...' : 'Hesapla →'}
          </button>
          <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>
            Boldea SG2 (2016) + Pyrhönen DREM (2009) + Boldea SG1 (2006)
          </span>
        </div>
      </form>

      <ResultsPanel results={results} moduleName="Senkron Generatör" projectName={projectName} />
    </div>
  );
}
