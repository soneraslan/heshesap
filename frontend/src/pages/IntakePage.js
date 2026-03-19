import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculateIntake } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

export default function IntakePage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { screenAngle:75, screenProfile:'rectangular', inletType:'rounded', intakeType:'dam', numUnits:1 }
  });
  const profile = watch('screenProfile');

  const onSubmit = async (data) => {
    setLoading(true);
    try { const res = await calculateIntake(data); setResults(res); toast.success('Hesaplama tamamlandı'); }
    catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Su Alma Yapısı & Izgara Kayıp Hesap Modülü</h2>
        <p>Başeşme (2003) Bölüm VI, s.155–165 — Kirschmer Eşitliği: ΔH_r = φ·(t/b)¹·³³·V²/2g·sinα</p>
      </div>
      <ModuleHeader
        icon={<svg width="44" height="44" viewBox="0 0 44 44" fill="none">
          <rect x="4" y="6" width="36" height="32" rx="2" stroke="#185FA5" strokeWidth="1.6" fill="none"/>
          <line x1="11" y1="6" x2="11" y2="38" stroke="#378ADD" strokeWidth="1.2"/>
          <line x1="17" y1="6" x2="17" y2="38" stroke="#378ADD" strokeWidth="1.2"/>
          <line x1="23" y1="6" x2="23" y2="38" stroke="#378ADD" strokeWidth="1.2"/>
          <line x1="29" y1="6" x2="29" y2="38" stroke="#378ADD" strokeWidth="1.2"/>
          <line x1="35" y1="6" x2="35" y2="38" stroke="#378ADD" strokeWidth="1.2"/>
          <path d="M4 22 Q22 14 40 22" stroke="#85B7EB" strokeWidth="1.5" fill="none" strokeDasharray="3 2"/>
        </svg>}
        color="#E6F1FB"
        title="Su Alma & Izgara Hesap Motoru"
        description="Kirschmer formülü ile ızgara hidrolik kayıpları (φ katsayısı — Başeşme Şekil 105b), kısmi/tam tıkanma ızgara yükleri (Şekil 104a-b), giriş ağzı kayıpları ve temizleyici yük hesabı."
        badges={[{label:'Başeşme (2003)',color:'blue'},{label:'s.155–165',color:'blue'},{label:'Kirschmer',color:'blue'},{label:'Şekil 104–105',color:'blue'}]}
      />
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">1</span>Sistem Parametreleri</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Tesis Debisi Q (m³/s)</label>
              <input className={`field-input ${errors.flowRate?'error':''}`} type="number" step="0.1" placeholder="ör. 50"
                {...register('flowRate',{required:true,min:0.1})} />
              {errors.flowRate && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Üst Su Seviyesi (m)</label>
              <input className={`field-input ${errors.headwater?'error':''}`} type="number" step="0.5" placeholder="ör. 850"
                {...register('headwater',{required:true})} />
              <span className="field-hint">Denizden yükseklik</span>
              {errors.headwater && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Alt Su Seviyesi (m)</label>
              <input className={`field-input ${errors.tailwater?'error':''}`} type="number" step="0.5" placeholder="ör. 700"
                {...register('tailwater',{required:true})} />
              {errors.tailwater && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Tesis Tipi</label>
              <select className="field-select" {...register('intakeType')}>
                <option value="dam">Baraj</option>
                <option value="canal">Kanal/Dere</option>
                <option value="tunnel">Tünel</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Ünite Sayısı</label>
              <input className="field-input" type="number" step="1" placeholder="1"
                {...register('numUnits',{min:1})} />
            </div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">2</span>Izgara Parametreleri (Başeşme Şekil 105a-b)</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Izgara Demiri Kalınlığı t (m)</label>
              <input className={`field-input ${errors.screenBarThickness?'error':''}`} type="number" step="0.001" placeholder="ör. 0.012"
                {...register('screenBarThickness',{required:true,min:0.005})} />
              <span className="field-hint">Tipik: 10–20 mm</span>
              {errors.screenBarThickness && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Izgara Demiri Aralığı b (m)</label>
              <input className={`field-input ${errors.screenBarSpacing?'error':''}`} type="number" step="0.005" placeholder="ör. 0.05"
                {...register('screenBarSpacing',{required:true,min:0.01})} />
              <span className="field-hint">Tipik: 40–100 mm</span>
              {errors.screenBarSpacing && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Izgara Açısı α (°)</label>
              <input className="field-input" type="number" step="1" placeholder="75"
                {...register('screenAngle',{min:45,max:90})} />
              <span className="field-hint">Yatay ile açı: 70–75°</span>
            </div>
            <div className="field-group">
              <label className="field-label">Profil Tipi (Başeşme Şekil 105b)</label>
              <select className="field-select" {...register('screenProfile')}>
                <option value="sharp_edge">Sivri Kenarlı (φ=2,42)</option>
                <option value="rectangular">Dikdörtgen Standart (φ=1,83)</option>
                <option value="round_front">Ön Yüzü Yuvarlak (φ=1,67)</option>
                <option value="round_both">Her İki Yüzü Yuvarlak (φ=1,02)</option>
                <option value="round_back">Arka Yüzü Yuvarlak (φ=0,76)</option>
                <option value="streamlined">Hidrodinamik (φ=0,72) ✓ En iyi</option>
                <option value="circular">Dairesel (φ=1,79)</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Izgara Önü Hızı V (m/s)</label>
              <input className="field-input" type="number" step="0.05" placeholder="Otomatik"
                {...register('screenVelocity')} />
              <span className="field-hint">Önerilen ≤ 1,0 m/s</span>
            </div>
            <div className="field-group">
              <label className="field-label">Izgara Genişliği B (m)</label>
              <input className="field-input" type="number" step="0.1" placeholder="ör. 5.0"
                {...register('screenWidth')} />
            </div>
            <div className="field-group">
              <label className="field-label">Izgara Yüksekliği H (m)</label>
              <input className="field-input" type="number" step="0.1" placeholder="ör. 4.0"
                {...register('screenHeight')} />
            </div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">3</span>Giriş Ağzı & Cebri Boru (Başeşme s.163)</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Giriş Ağzı Tipi</label>
              <select className="field-select" {...register('inletType')}>
                <option value="bell_mouth">Çan Ağızlı (ξ=0,04) — En iyi</option>
                <option value="rounded">Yuvarlatılmış (ξ=0,10)</option>
                <option value="sharp_edge">Keskin Kenarlı (ξ=0,50)</option>
                <option value="projecting">Çıkıntılı (ξ=0,80)</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Cebri Boru Çapı D (m)</label>
              <input className="field-input" type="number" step="0.05" placeholder="ör. 1.80"
                {...register('penstock_D')} />
            </div>
          </div>
        </div>
        <div style={{padding:'0 0 24px'}}>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading?'Hesaplanıyor...':'💧 Izgara & Giriş Kayıplarını Hesapla'}
          </button>
        </div>
      </form>
      {results && <ResultsPanel results={results} moduleName="Su Alma Yapısı" projectName={projectName} />}
    </div>
  );
}
