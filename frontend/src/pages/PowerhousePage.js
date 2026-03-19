import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculatePowerhouse } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

export default function PowerhousePage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { turbineType:'francis', unitCount:1, siteType:'surface' }
  });
  const turbType = watch('turbineType');

  const onSubmit = async (data) => {
    setLoading(true);
    try { const res = await calculatePowerhouse(data); setResults(res); toast.success('Hesaplama tamamlandı'); }
    catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Santral Binası Boyutlandırma & Köprü Vinci Modülü</h2>
        <p>Başeşme (2003) Bölüm V, Şekil 79–98 — Yerleşim, ağırlıklar, DIN standardı kren seçimi</p>
      </div>
      <ModuleHeader
        icon={<svg width="44" height="44" viewBox="0 0 44 44" fill="none">
          <rect x="4" y="20" width="36" height="18" rx="1" stroke="#185FA5" strokeWidth="1.6" fill="none"/>
          <rect x="10" y="14" width="24" height="8" rx="1" stroke="#185FA5" strokeWidth="1.3" fill="none"/>
          <line x1="4" y1="14" x2="40" y2="14" stroke="#85B7EB" strokeWidth="1.2"/>
          <line x1="8" y1="10" x2="36" y2="10" stroke="#185FA5" strokeWidth="1.5"/>
          <line x1="8" y1="10" x2="8" y2="14" stroke="#185FA5" strokeWidth="1.2"/>
          <line x1="36" y1="10" x2="36" y2="14" stroke="#185FA5" strokeWidth="1.2"/>
          <rect x="8" y="24" width="6" height="14" stroke="#378ADD" strokeWidth="1" fill="rgba(55,138,221,0.08)"/>
          <rect x="19" y="24" width="6" height="14" stroke="#378ADD" strokeWidth="1" fill="rgba(55,138,221,0.08)"/>
          <rect x="30" y="24" width="6" height="14" stroke="#378ADD" strokeWidth="1" fill="rgba(55,138,221,0.08)"/>
        </svg>}
        color="#E6F1FB"
        title="Santral Binası & Köprü Vinci"
        description="Türbin-generatör yerleşim prensipleri (Başeşme Şekil 79–92): ünite bloku boyutları, generatör yuvası, galeri, kumanda odası. Ağırlık tahminleri (Şekil 93) ve DIN standardı kren seçimi (Şekil 98)."
        badges={[{label:'Başeşme (2003)',color:'blue'},{label:'Bölüm V s.133–152',color:'blue'},{label:'DIN Kren',color:'blue'}]}
      />
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">1</span>Türbin Parametreleri</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Türbin Tipi</label>
              <select className="field-select" {...register('turbineType')}>
                <option value="francis">Francis</option>
                <option value="kaplan">Kaplan</option>
                <option value="pelton">Pelton</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Rotor Çapı D₁ (m)</label>
              <input className={`field-input ${errors.runnerDiameter?'error':''}`} type="number" step="0.01" placeholder="ör. 2.10"
                {...register('runnerDiameter',{required:true,min:0.1})} />
              <span className="field-hint">Türbin modülünden alın</span>
              {errors.runnerDiameter && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Ünite Sayısı</label>
              <input className="field-input" type="number" step="1" placeholder="1"
                {...register('unitCount',{min:1,max:12})} />
            </div>
            <div className="field-group">
              <label className="field-label">Tesis Tipi</label>
              <select className="field-select" {...register('siteType')}>
                <option value="surface">Yerüstü</option>
                <option value="underground">Yeraltı</option>
              </select>
            </div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">2</span>Generatör Parametreleri (Başeşme Şekil 93)</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Generatör Gücü Sₙ (kVA)</label>
              <input className="field-input" type="number" step="100" placeholder="ör. 15000"
                {...register('generatorPower')} />
              <span className="field-hint">Ağırlık tahmini için</span>
            </div>
            <div className="field-group">
              <label className="field-label">Generatör Devri (dev/dak)</label>
              <input className="field-input" type="number" step="1" placeholder="ör. 150"
                {...register('generatorRPM')} />
            </div>
            <div className="field-group">
              <label className="field-label">Generatör Yuvası Çapı D_G (mm)</label>
              <input className="field-input" type="number" step="100" placeholder="Otomatik hesaplanır"
                {...register('generatorDiameter')} />
            </div>
            <div className="field-group">
              <label className="field-label">Gen. Rotor Ağırlığı (ton)</label>
              <input className="field-input" type="number" step="0.5" placeholder="Otomatik tahmin"
                {...register('generatorRotorWeightInput')} />
            </div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">3</span>Yerleşim Bilgileri (Başeşme Şekil 84–92)</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Emme Borusu Uzunluğu (m)</label>
              <input className="field-input" type="number" step="0.1" placeholder="Otomatik: 4,5×D₁"
                {...register('draftTubeLength')} />
            </div>
            <div className="field-group">
              <label className="field-label">Salyangoz Genişliği (mm)</label>
              <input className="field-input" type="number" step="100" placeholder="Otomatik: 2,5×D₁"
                {...register('spiralCaseWidth')} />
            </div>
            <div className="field-group">
              <label className="field-label">Türbin Rotor Ağırlığı (ton)</label>
              <input className="field-input" type="number" step="0.5" placeholder="Otomatik tahmin"
                {...register('turbineRunnerWeightInput')} />
              <span className="field-hint">
                {turbType==='francis'?'Francis: ≈ 7,5·D₁²·⁸':turbType==='kaplan'?'Kaplan: ≈ 5,0·D₁²·⁶':'Pelton: ≈ 4,5·D₁²·⁴'}
              </span>
            </div>
          </div>
        </div>
        <div style={{padding:'0 0 24px'}}>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading?'Hesaplanıyor...':'🏗 Santral Binasını Boyutlandır'}
          </button>
        </div>
      </form>
      {results && <ResultsPanel results={results} moduleName="Santral Binası" projectName={projectName} />}
    </div>
  );
}
