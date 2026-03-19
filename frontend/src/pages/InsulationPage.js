// InsulationPage.js
import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculateInsulation } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

export function InsulationPage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState:{errors} } = useForm({
    defaultValues:{ systemType:'eff', altitude:500, insulationClass:'I', overvoltageK:1.4, coordK:1.25, safetyK:1.15 }
  });
  const onSubmit = async(data)=>{
    setLoading(true);
    try{ setResults(await calculateInsulation(data)); toast.success('Hesaplama tamamlandı'); }
    catch(e){ toast.error(e.message); } finally{ setLoading(false); }
  };
  return (
    <div>
      <div className="page-header"><h2>İzolasyon Koordinasyonu Modülü</h2><p>IEC 60071 standardına göre BIL/SIL, parafudr ve boşluk mesafesi hesabı</p></div>
      <ModuleHeader icon={
        <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
          <path d="M22 8 L22 36" stroke="#993556" strokeWidth="1.6" strokeLinecap="round"/>
          <path d="M13 13 L31 13" stroke="#993556" strokeWidth="1.6" strokeLinecap="round"/>
          <path d="M10 20 L34 20" stroke="#993556" strokeWidth="1.6" strokeLinecap="round"/>
          <path d="M13 27 L31 27" stroke="#993556" strokeWidth="1.6" strokeLinecap="round"/>
          <path d="M16 34 L28 34" stroke="#993556" strokeWidth="1.6" strokeLinecap="round"/>
          <circle cx="22" cy="8" r="2.5" fill="#993556"/>
          <path d="M18 10 Q14 15 15 19" stroke="#D4537E" strokeWidth="1.1" fill="none" strokeLinecap="round"/>
        </svg>
      } color="#FBEAF0" title="İzolasyon Koordinasyonu Hesap Motoru"
        description="Sistem gerilimi ve topraklama tipine göre BIL/SIL değerleri, parafudr koruma seviyesi ve hava boşluk mesafeleri hesaplanır."
        badges={[{label:'IEC 60071',color:'pink'},{label:'BIL',color:'pink'},{label:'SIL',color:'pink'},{label:'Parafudr',color:'pink'}]}/>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">1</span>Sistem Gerilimi</div>
          <div className="fields-grid">
            <div className="field-group"><label className="field-label">Nominal Sistem Gerilimi U<sub>n</sub> (kV)</label>
              <input className={`field-input ${errors.systemVoltage?'error':''}`} type="number" step="1" placeholder="ör. 154"
                {...register('systemVoltage',{required:true,min:1})}/>{errors.systemVoltage&&<span className="field-error">Giriniz</span>}</div>
            <div className="field-group"><label className="field-label">En Yüksek Sistem Gerilimi U<sub>m</sub> (kV)</label>
              <input className="field-input" type="number" step="1" placeholder="ör. 170 (boş=Un×1.1)" {...register('maxVoltage')}/>
              <span className="field-hint">Boş bırakılırsa Un × 1.10 alınır</span></div>
            <div className="field-group"><label className="field-label">Sistem Tipi</label>
              <select className="field-select" {...register('systemType')}>
                <option value="eff">Etkin Topraklamalı</option>
                <option value="res">Dirençli Topraklamalı</option>
                <option value="iso">İzole Nötr</option>
              </select></div>
            <div className="field-group"><label className="field-label">Rakım (m)</label>
              <input className="field-input" type="number" step="50" min="0" {...register('altitude')}/></div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">2</span>Koordinasyon Sınıfı ve Katsayılar</div>
          <div className="fields-grid">
            <div className="field-group"><label className="field-label">İzolasyon Sınıfı</label>
              <select className="field-select" {...register('insulationClass')}>
                <option value="I">Sınıf I — Tam İzolasyon</option>
                <option value="II">Sınıf II — Azaltılmış</option>
              </select></div>
            <div className="field-group"><label className="field-label">Aşırı Gerilim Faktörü k<sub>f</sub></label>
              <input className="field-input" type="number" step="0.05" min="1.0" max="2.0" {...register('overvoltageK')}/></div>
            <div className="field-group"><label className="field-label">Koordinasyon Faktörü K<sub>c</sub></label>
              <input className="field-input" type="number" step="0.05" min="1.0" max="1.5" {...register('coordK')}/></div>
            <div className="field-group"><label className="field-label">Güvenlik Faktörü K<sub>s</sub></label>
              <input className="field-input" type="number" step="0.05" min="1.0" max="1.3" {...register('safetyK')}/></div>
          </div>
        </div>
        <div className="action-row">
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading&&<span className="spinner"/>}{loading?'Hesaplanıyor...':'Hesapla →'}
          </button>
        </div>
      </form>
      <ResultsPanel results={results} moduleName="İzolasyon Koordinasyonu" projectName={projectName}/>
    </div>
  );
}

export default InsulationPage;
