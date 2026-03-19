import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculateTurbine } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

const TurbineIcon = () => (
  <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
    <circle cx="22" cy="22" r="9" stroke="#185FA5" strokeWidth="1.6" fill="none"/>
    <circle cx="22" cy="22" r="2.5" fill="#185FA5"/>
    <path d="M22 13 Q26 17 26 21" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
    <path d="M22 13 Q18 17 18 21" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
    <path d="M31 22 Q27 26 23 26" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
    <path d="M31 22 Q27 18 23 18" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
    <path d="M22 31 Q26 27 26 23" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
    <path d="M22 31 Q18 27 18 23" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
    <path d="M13 22 Q17 26 21 26" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
    <path d="M13 22 Q17 18 21 18" stroke="#185FA5" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
    <line x1="22" y1="22" x2="22" y2="38" stroke="#0C447C" strokeWidth="1.8" strokeLinecap="round"/>
    <rect x="18" y="36" width="8" height="4" rx="1" fill="#0C447C"/>
  </svg>
);

export default function TurbinePage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      turbineType: 'francis', efficiency: 92, frequency: 50,
      poles: 12, safeFactor: 1.15, submergence: -3.5
    }
  });
  const turbineType = watch('turbineType');
  const headHints = { francis: 'Brown & Whippen tipik: 40–600 m', kaplan: 'Kitap Tablo 3: 5–70 m', pelton: 'Impulse türbin: 200–1800 m' };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const res = await calculateTurbine(data);
      setResults(res);
      toast.success('Hesaplama tamamlandi');
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Türbin Tasarım Modülü</h2>
        <p>IEC 60193 + Brown &amp; Whippen yöntemi — Runner geometrisi, hız üçgeni ve kavitasyon analizi</p>
      </div>
      <ModuleHeader icon={<TurbineIcon />} color="#E6F1FB" title="Türbin Hesap Motoru"
        description="Logan & Roy (2003) Ch.15 referanslı. Runner çapı, wicket gate geometrisi, Euler denklemi, Thoma σ ve deneysel σ_c karşılaştırması. Pelton kova ve nozul boyutları dahil."
        badges={[{label:'IEC 60193',color:'blue'},{label:'Brown & Whippen',color:'blue'},{label:'Tablo 3 & 4',color:'blue'},{label:'Euler Eq.',color:'blue'}]}
      />

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">1</span>Türbin Tipi ve Hidrolik Parametreler</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Türbin Tipi</label>
              <select className="field-select" {...register('turbineType', { required: true })}>
                <option value="francis">Francis (Radyal — Karma Akışlı)</option>
                <option value="kaplan">Kaplan (Eksenel Akışlı, Ayarlı Kanatlı)</option>
                <option value="pelton">Pelton (İmpuls)</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Net Düşü H<sub>net</sub> (m)</label>
              <input className={`field-input ${errors.netHead ? 'error' : ''}`}
                type="number" step="0.5" placeholder="ör. 80"
                {...register('netHead', { required: true, min: 0.5 })} />
              <span className="field-hint">{headHints[turbineType]}</span>
              {errors.netHead && <span className="field-error">Zorunlu alan</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Tasarım Debisi Q (m³/s)</label>
              <input className={`field-input ${errors.flowRate ? 'error' : ''}`}
                type="number" step="0.1" placeholder="ör. 25"
                {...register('flowRate', { required: true, min: 0.1 })} />
              {errors.flowRate && <span className="field-error">Zorunlu alan</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Türbin Verimi η (%)</label>
              <input className="field-input" type="number" step="0.5" min="70" max="98"
                {...register('efficiency', { required: true })} />
              <span className="field-hint">Francis/Kaplan tasarım noktası: 88–94%</span>
            </div>
          </div>
        </div>

        <div className="form-section">
          <div className="form-section-title"><span className="step-num">2</span>Rotor ve Hız Parametreleri</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Şebeke Frekansı (Hz)</label>
              <select className="field-select" {...register('frequency')}>
                <option value="50">50 Hz (Türkiye)</option>
                <option value="60">60 Hz</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Pol Sayısı p</label>
              <input className="field-input" type="number" step="2" min="2" max="96"
                {...register('poles', { required: true })} />
              <span className="field-hint">Çift sayı — senkron hızı belirler</span>
            </div>
            <div className="field-group">
              <label className="field-label">Güvenlik Katsayısı k<sub>s</sub></label>
              <input className="field-input" type="number" step="0.01" min="1.0" max="1.5"
                {...register('safeFactor')} />
            </div>
            <div className="field-group">
              <label className="field-label">Kurulum Yüksekliği H<sub>s</sub> (m)</label>
              <input className="field-input" type="number" step="0.1"
                {...register('submergence')} />
              <span className="field-hint">Negatif = emme altında (kavitasyon güvenliği artar)</span>
            </div>
          </div>
        </div>

        {turbineType === 'pelton' && (
          <div className="form-section" style={{ borderLeft: '3px solid #185FA5' }}>
            <div className="form-section-title"><span className="step-num">!</span>Pelton Bilgisi</div>
            <p style={{ fontSize: 12, color: 'var(--gray-600)', lineHeight: 1.7 }}>
              Pelton türbinleri için kova boyutları (B/d=3, L/d=2.65, T/d=0.875) ve nozul boyutları
              (d₁/d=1.3, α=75°, β=50°) <strong>Shepherd yöntemi</strong> (Kadambi &amp; Prasad [6], s.891–892) ile
              otomatik hesaplanır. Suya batma (H_s) geçerli değil — Pelton açık atmosferde çalışır.
            </p>
          </div>
        )}

        <div className="action-row">
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading && <span className="spinner" />}
            {loading ? 'Hesaplaniyor...' : 'Hesapla →'}
          </button>
          <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>
            Kaynak: Logan &amp; Roy (2003) — Brown &amp; Whippen yöntemi
          </span>
        </div>
      </form>

      <ResultsPanel results={results} moduleName="Türbin" projectName={projectName} />
    </div>
  );
}
