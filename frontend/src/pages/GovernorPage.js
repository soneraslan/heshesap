import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculateGovernor } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

export default function GovernorPage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState:{errors} } = useForm({
    defaultValues:{ waterStartingTime:1.2, inertiaConstant:6.0, mechanicalStartTime:8.0, permanentDroop:4.0, transientDroop:25, resetTime:5.0, turbineType:'francis' }
  });
  const onSubmit = async(data)=>{
    setLoading(true);
    try{ setResults(await calculateGovernor(data)); toast.success('Hesaplama tamamlandı'); }
    catch(e){ toast.error(e.message); } finally{ setLoading(false); }
  };
  return (
    <div>
      <div className="page-header"><h2>Hız Regülatörü (Governor) Modülü</h2><p>IEC 61362 / IEEE 1207 standardına göre PID parametresi ve stabilite analizi</p></div>
      <ModuleHeader icon={
        <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
          <circle cx="22" cy="22" r="12" stroke="#BA7517" strokeWidth="1.6" fill="none"/>
          <line x1="22" y1="10" x2="22" y2="6"  stroke="#BA7517" strokeWidth="1.6" strokeLinecap="round"/>
          <line x1="34" y1="22" x2="38" y2="22" stroke="#BA7517" strokeWidth="1.6" strokeLinecap="round"/>
          <line x1="22" y1="34" x2="22" y2="38" stroke="#BA7517" strokeWidth="1.6" strokeLinecap="round"/>
          <line x1="10" y1="22" x2="6"  y2="22" stroke="#BA7517" strokeWidth="1.6" strokeLinecap="round"/>
          <circle cx="22" cy="22" r="3.5" fill="#BA7517"/>
          <path d="M22 22 L29 15" stroke="#EF9F27" strokeWidth="1.8" strokeLinecap="round"/>
          <circle cx="29" cy="15" r="2" fill="#EF9F27"/>
          <path d="M18 28 Q15 23 18 18" stroke="#633806" strokeWidth="1.1" fill="none" strokeLinecap="round"/>
        </svg>
      } color="#FAEEDA" title="Hız Regülatörü Hesap Motoru"
        description="Su başlama süresi, atalet sabiti ve düşüm değerlerinden PID kazançları, stabilite kriteri ve su darbesi analizi yapılır."
        badges={[{label:'IEC 61362',color:'amber'},{label:'IEEE 1207',color:'amber'},{label:'PID',color:'amber'},{label:'Su Darbesi',color:'amber'}]}/>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">1</span>Sistem Parametreleri</div>
          <div className="fields-grid">
            <div className="field-group"><label className="field-label">Türbin Nominal Gücü P<sub>n</sub> (MW)</label>
              <input className={`field-input ${errors.turbinePowerMW?'error':''}`} type="number" step="0.5" placeholder="ör. 50"
                {...register('turbinePowerMW',{required:true,min:0.1})}/>{errors.turbinePowerMW&&<span className="field-error">Giriniz</span>}</div>
            <div className="field-group"><label className="field-label">Su Başlama Süresi T<sub>w</sub> (s)</label>
              <input className="field-input" type="number" step="0.1" min="0.1" max="10"
                {...register('waterStartingTime',{required:true})}/>
              <span className="field-hint">Tipik: 0.5–2.5 s</span></div>
            <div className="field-group"><label className="field-label">Atalet Sabiti H (s)</label>
              <input className="field-input" type="number" step="0.1" min="1" max="15"
                {...register('inertiaConstant',{required:true})}/>
              <span className="field-hint">Tipik HES: 4–10 s</span></div>
            <div className="field-group"><label className="field-label">Mekanik Başlama Süresi T<sub>m</sub> (s)</label>
              <input className="field-input" type="number" step="0.1" min="1" max="20" {...register('mechanicalStartTime')}/></div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">2</span>PID Ayar Parametreleri</div>
          <div className="fields-grid">
            <div className="field-group"><label className="field-label">Kalıcı Düşüm b<sub>p</sub> (%)</label>
              <input className="field-input" type="number" step="0.1" min="0.5" max="10"
                {...register('permanentDroop')}/>
              <span className="field-hint">Tipik: 2–6%</span></div>
            <div className="field-group"><label className="field-label">Geçici Düşüm b<sub>t</sub> (%)</label>
              <input className="field-input" type="number" step="1" min="5" max="80" {...register('transientDroop')}/></div>
            <div className="field-group"><label className="field-label">Sıfırlama Süresi T<sub>r</sub> (s)</label>
              <input className="field-input" type="number" step="0.5" min="0.5" max="30" {...register('resetTime')}/></div>
            <div className="field-group"><label className="field-label">Türbin Tipi</label>
              <select className="field-select" {...register('turbineType')}>
                <option value="francis">Francis</option><option value="kaplan">Kaplan</option><option value="pelton">Pelton</option>
              </select></div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">3</span>Boru Hattı Verileri (Opsiyonel)</div>
          <div className="fields-grid">
            <div className="field-group"><label className="field-label">Boru Uzunluğu L (m)</label>
              <input className="field-input" type="number" step="10" placeholder="ör. 500" {...register('pipeLength')}/></div>
            <div className="field-group"><label className="field-label">Boru Çapı D (m)</label>
              <input className="field-input" type="number" step="0.05" placeholder="ör. 2.5" {...register('pipeDiameter')}/></div>
            <div className="field-group"><label className="field-label">Tasarım Debisi Q (m³/s)</label>
              <input className="field-input" type="number" step="0.1" placeholder="ör. 25" {...register('designFlow')}/></div>
            <div className="field-group"><label className="field-label">Net Düşü H (m)</label>
              <input className="field-input" type="number" step="1" placeholder="ör. 80" {...register('netHead')}/></div>
          </div>
        </div>
        <div className="action-row">
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading&&<span className="spinner"/>}{loading?'Hesaplanıyor...':'Hesapla →'}
          </button>
        </div>
      </form>
      <ResultsPanel results={results} moduleName="Hız Regülatörü" projectName={projectName}/>
    </div>
  );
}
