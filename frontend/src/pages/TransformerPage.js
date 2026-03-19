import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculateTransformer } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

export default function TransformerPage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState:{errors} } = useForm({
    defaultValues:{ frequency:50, shortCircuitImpedance:12, vectorGroup:'YNd11', coolingType:'ONAN', loadFactor:0.85, altitude:500, ambientTemp:30 }
  });
  const onSubmit = async(data)=>{
    setLoading(true);
    try{ setResults(await calculateTransformer(data)); toast.success('Hesaplama tamamlandı'); }
    catch(e){ toast.error(e.message); } finally{ setLoading(false); }
  };
  return (
    <div>
      <div className="page-header"><h2>Güç Transformatörü Tasarım Modülü</h2><p>IEC 60076 standardına göre ünite ve blok trafo boyutlandırması</p></div>
      <ModuleHeader icon={
        <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
          <rect x="6" y="12" width="13" height="20" rx="2" stroke="#533AB7" strokeWidth="1.4" fill="none"/>
          <rect x="25" y="12" width="13" height="20" rx="2" stroke="#533AB7" strokeWidth="1.4" fill="none"/>
          <path d="M19 17 Q22 17 22 22 Q22 27 25 27" stroke="#533AB7" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
          <path d="M19 27 Q22 27 22 22 Q22 17 25 17" stroke="#533AB7" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
          <line x1="12" y1="6" x2="12" y2="12" stroke="#533AB7" strokeWidth="1.4" strokeLinecap="round"/>
          <line x1="32" y1="6" x2="32" y2="12" stroke="#533AB7" strokeWidth="1.4" strokeLinecap="round"/>
          <line x1="12" y1="32" x2="12" y2="38" stroke="#533AB7" strokeWidth="1.4" strokeLinecap="round"/>
          <line x1="32" y1="32" x2="32" y2="38" stroke="#533AB7" strokeWidth="1.4" strokeLinecap="round"/>
          <circle cx="12" cy="5" r="2" fill="#533AB7"/><circle cx="32" cy="5" r="2" fill="#533AB7"/>
        </svg>
      } color="#EEEDFE" title="Güç Trafosu Hesap Motoru"
        description="YG/AG gerilimleri, kısa devre empedansı, kayıplar ve çevre koşullarından trafo nominal akımları, verim ve derating faktörleri."
        badges={[{label:'IEC 60076',color:'purple'},{label:'ONAN/ONAF',color:'purple'},{label:'YNd11',color:'purple'}]}/>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">1</span>Temel Parametreler</div>
          <div className="fields-grid">
            <div className="field-group"><label className="field-label">Nominal Güç S<sub>n</sub> (MVA)</label>
              <input className={`field-input ${errors.ratedPower?'error':''}`} type="number" step="0.5" placeholder="ör. 50" {...register('ratedPower',{required:true})}/></div>
            <div className="field-group"><label className="field-label">YG Gerilimi U<sub>1</sub> (kV)</label>
              <input className={`field-input ${errors.hvVoltage?'error':''}`} type="number" step="0.5" placeholder="ör. 154" {...register('hvVoltage',{required:true})}/></div>
            <div className="field-group"><label className="field-label">AG Gerilimi U<sub>2</sub> (kV)</label>
              <input className={`field-input ${errors.lvVoltage?'error':''}`} type="number" step="0.1" placeholder="ör. 10.5" {...register('lvVoltage',{required:true})}/></div>
            <div className="field-group"><label className="field-label">Frekans (Hz)</label>
              <select className="field-select" {...register('frequency')}><option value="50">50 Hz</option><option value="60">60 Hz</option></select></div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">2</span>Elektriksel Özellikler</div>
          <div className="fields-grid">
            <div className="field-group"><label className="field-label">Kısa Devre Empedansı u<sub>k</sub> (%)</label>
              <input className="field-input" type="number" step="0.1" min="4" max="20" {...register('shortCircuitImpedance')}/></div>
            <div className="field-group"><label className="field-label">No-Load Kayıp P<sub>0</sub> (kW)</label>
              <input className="field-input" type="number" step="1" placeholder="ör. 45" {...register('noLoadLoss')}/></div>
            <div className="field-group"><label className="field-label">Load Kayıp P<sub>k</sub> (kW)</label>
              <input className="field-input" type="number" step="1" placeholder="ör. 200" {...register('loadLoss')}/></div>
            <div className="field-group"><label className="field-label">Bağlantı Grubu</label>
              <select className="field-select" {...register('vectorGroup')}>
                <option value="YNd11">YNd11</option><option value="YNyn0">YNyn0</option><option value="Dyn11">Dyn11</option>
              </select></div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">3</span>Soğutma ve Kurulum</div>
          <div className="fields-grid">
            <div className="field-group"><label className="field-label">Soğutma Tipi</label>
              <select className="field-select" {...register('coolingType')}>
                <option value="ONAN">ONAN (doğal yağ)</option><option value="ONAF">ONAF (fan)</option><option value="OFAF">OFAF (zorlanmış)</option>
              </select></div>
            <div className="field-group"><label className="field-label">Yük Faktörü β</label>
              <input className="field-input" type="number" step="0.01" min="0.1" max="1.0" {...register('loadFactor')}/></div>
            <div className="field-group"><label className="field-label">Rakım (m)</label>
              <input className="field-input" type="number" step="50" min="0" {...register('altitude')}/></div>
            <div className="field-group"><label className="field-label">Ortam Sıcaklığı (°C)</label>
              <input className="field-input" type="number" step="1" min="-10" max="50" {...register('ambientTemp')}/></div>
          </div>
        </div>
        <div className="action-row">
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading&&<span className="spinner"/>}{loading?'Hesaplanıyor...':'Hesapla →'}
          </button>
        </div>
      </form>
      <ResultsPanel results={results} moduleName="Güç Trafosu" projectName={projectName}/>
    </div>
  );
}
