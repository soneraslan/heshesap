import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculateAuxiliary } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

export default function AuxiliaryPage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState:{errors} } = useForm({
    defaultValues:{ auxRatioPercent:1.5, demandFactor:0.75, acVoltage:400, dcVoltage:110, backupHours:8, batteryCells:55 }
  });
  const onSubmit = async(data)=>{
    setLoading(true);
    try{ setResults(await calculateAuxiliary(data)); toast.success('Hesaplama tamamlandı'); }
    catch(e){ toast.error(e.message); } finally{ setLoading(false); }
  };
  return (
    <div>
      <div className="page-header"><h2>Yardımcı Servis Sistemi Modülü</h2><p>IEC 60364 standardına göre AC/DC yardımcı servis ve akü boyutlandırması</p></div>
      <ModuleHeader icon={
        <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
          <rect x="7"  y="18" width="9" height="10" rx="1.5" stroke="#3B6D11" strokeWidth="1.4" fill="none"/>
          <rect x="18" y="14" width="9" height="14" rx="1.5" stroke="#3B6D11" strokeWidth="1.4" fill="none"/>
          <rect x="29" y="20" width="8"  height="8"  rx="1.5" stroke="#3B6D11" strokeWidth="1.4" fill="none"/>
          <line x1="11.5" y1="28" x2="11.5" y2="36" stroke="#3B6D11" strokeWidth="1.4" strokeLinecap="round"/>
          <line x1="22.5" y1="28" x2="22.5" y2="36" stroke="#3B6D11" strokeWidth="1.4" strokeLinecap="round"/>
          <line x1="33"   y1="28" x2="33"   y2="36" stroke="#3B6D11" strokeWidth="1.4" strokeLinecap="round"/>
          <line x1="8" y1="36" x2="36" y2="36" stroke="#3B6D11" strokeWidth="1.4" strokeLinecap="round"/>
          <circle cx="11.5" cy="15" r="3" stroke="#3B6D11" strokeWidth="1.4" fill="none"/>
          <line x1="11.5" y1="12" x2="11.5" y2="10" stroke="#3B6D11" strokeWidth="1.2"/>
        </svg>
      } color="#EAF3DE" title="Yardımcı Servis Hesap Motoru"
        description="Kurulu güç oranından ihtiyaç gücü, AC kablo kesiti, DC akü kapasitesi ve UPS boyutlandırması hesaplanır."
        badges={[{label:'IEC 60364',color:'green'},{label:'UPS',color:'green'},{label:'Akü',color:'green'},{label:'DC 110V',color:'green'}]}/>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">1</span>AC Yardımcı Servis</div>
          <div className="fields-grid">
            <div className="field-group"><label className="field-label">Santral Kurulu Gücü (MW)</label>
              <input className={`field-input ${errors.plantPowerMW?'error':''}`} type="number" step="1" placeholder="ör. 150"
                {...register('plantPowerMW',{required:true,min:0.1})}/>{errors.plantPowerMW&&<span className="field-error">Giriniz</span>}</div>
            <div className="field-group"><label className="field-label">AC Şebeke Gerilimi (V)</label>
              <select className="field-select" {...register('acVoltage')}>
                <option value="400">400 V (3 Faz)</option><option value="230">230 V (1 Faz)</option><option value="6600">6600 V</option>
              </select></div>
            <div className="field-group"><label className="field-label">İhtiyaç Gücü Oranı (%)</label>
              <input className="field-input" type="number" step="0.1" min="0.5" max="5" {...register('auxRatioPercent')}/>
              <span className="field-hint">Tipik HES: 0.8–2.5%</span></div>
            <div className="field-group"><label className="field-label">Eşzamanlılık Faktörü k<sub>d</sub></label>
              <input className="field-input" type="number" step="0.05" min="0.3" max="1.0" {...register('demandFactor')}/></div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">2</span>DC Sistem ve Akü</div>
          <div className="fields-grid">
            <div className="field-group"><label className="field-label">DC Bara Gerilimi (V)</label>
              <select className="field-select" {...register('dcVoltage')}>
                <option value="110">110 V DC</option><option value="220">220 V DC</option><option value="48">48 V DC</option>
              </select></div>
            <div className="field-group"><label className="field-label">DC Yük (A)</label>
              <input className="field-input" type="number" step="1" placeholder="ör. 50" {...register('dcLoad')}/></div>
            <div className="field-group"><label className="field-label">Yedekleme Süresi (saat)</label>
              <input className="field-input" type="number" step="1" min="1" max="48" {...register('backupHours')}/></div>
            <div className="field-group"><label className="field-label">Akü Hücre Sayısı</label>
              <input className="field-input" type="number" step="1" min="10" max="200" {...register('batteryCells')}/>
              <span className="field-hint">Kurşun-asit: 2V/hücre</span></div>
          </div>
        </div>
        <div className="action-row">
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading&&<span className="spinner"/>}{loading?'Hesaplanıyor...':'Hesapla →'}
          </button>
        </div>
      </form>
      <ResultsPanel results={results} moduleName="Yardımcı Servis" projectName={projectName}/>
    </div>
  );
}
