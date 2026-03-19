import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculateSpiralCase } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

export default function SpiralCasePage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { turbineType:'francis', spiralAngle:345, guidevaneCount:16, sections:8, material:'steel' }
  });
  const mat = watch('material');

  const onSubmit = async (data) => {
    setLoading(true);
    try { const res = await calculateSpiralCase(data); setResults(res); toast.success('Hesaplama tamamlandı'); }
    catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Türbin Salyangoz (Spiral Case) Tasarım Modülü</h2>
        <p>Başeşme (2003) s.302–308 — Trigonometrik integral metodu, C₀ = 0,9·√H, Eşitlik 94–98a</p>
      </div>
      <ModuleHeader
        icon={<svg width="44" height="44" viewBox="0 0 44 44" fill="none">
          <path d="M22 22 m-14 0 a14 14 0 1 1 0.1 0" stroke="#185FA5" strokeWidth="1.8" fill="none"/>
          <path d="M22 22 m-9 0 a9 9 0 1 1 0.08 0" stroke="#378ADD" strokeWidth="1.4" fill="none"/>
          <path d="M22 22 m-5 0 a5 5 0 1 1 0.05 0" stroke="#85B7EB" strokeWidth="1.2" fill="none"/>
          <circle cx="22" cy="22" r="2.5" fill="#185FA5"/>
        </svg>}
        color="#E6F1FB"
        title="Salyangoz Kesit Hesap Motoru"
        description="Dairesel kesitli Francis/Kaplan salyangozları için giriş hızı C₀=0,9·√H (Başeşme s.302), her θ açısında kesit yarıçapı (Eşitlik 94–98a), cebri boru çapı, ağırlık tahmini ve yönlendirici kanat geometrisi."
        badges={[{label:'Başeşme (2003)',color:'blue'},{label:'s.302–308',color:'blue'},{label:'Eşitlik 94–98a',color:'blue'}]}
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
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Net Düşü Hₑ (m)</label>
              <input className={`field-input ${errors.netHead?'error':''}`} type="number" step="0.5" placeholder="ör. 120"
                {...register('netHead',{required:true,min:1})} />
              {errors.netHead && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Debi Q (m³/s)</label>
              <input className={`field-input ${errors.flowRate?'error':''}`} type="number" step="0.1" placeholder="ör. 25"
                {...register('flowRate',{required:true,min:0.1})} />
              {errors.flowRate && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Rotor Çapı D₁ (m)</label>
              <input className={`field-input ${errors.runnerDiameter?'error':''}`} type="number" step="0.01" placeholder="ör. 2.10"
                {...register('runnerDiameter',{required:true,min:0.1})} />
              <span className="field-hint">Türbin modülünden alın</span>
              {errors.runnerDiameter && <span className="field-error">Zorunlu</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Ayar Kanadı Yüksekliği b₀ (m)</label>
              <input className="field-input" type="number" step="0.01" placeholder="ör. 0.42"
                {...register('gateHeight')} />
              <span className="field-hint">Türbin modülünden (opsiyonel)</span>
            </div>
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">2</span>Salyangoz Geometrisi</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Sarım Açısı θ (°)</label>
              <input className="field-input" type="number" step="5" placeholder="345"
                {...register('spiralAngle',{min:180,max:360})} />
              <span className="field-hint">Standart: 330–360°</span>
            </div>
            <div className="field-group">
              <label className="field-label">Yönlendirici Kanat Sayısı Z₀</label>
              <input className="field-input" type="number" step="4" placeholder="16"
                {...register('guidevaneCount',{min:8,max:32})} />
              <span className="field-hint">4'ün katı: 12, 16, 20, 24</span>
            </div>
            <div className="field-group">
              <label className="field-label">Kesit Sayısı</label>
              <select className="field-select" {...register('sections')}>
                <option value="4">4 kesit</option>
                <option value="6">6 kesit</option>
                <option value="8">8 kesit (önerilen)</option>
                <option value="12">12 kesit (detaylı)</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Giriş Hızı C₀ (m/s)</label>
              <input className="field-input" type="number" step="0.1" placeholder="Otomatik: 0,9·√H"
                {...register('inletVelocity')} />
            </div>
            <div className="field-group">
              <label className="field-label">Malzeme</label>
              <select className="field-select" {...register('material')}>
                <option value="steel">Çelik (maks. 12 m/s)</option>
                <option value="concrete">Beton (maks. 7 m/s)</option>
              </select>
              <span className="field-hint">{mat==='concrete'?'C₀ ≤ 7,0 m/s — Başeşme s.302':'C₀ ≤ 11–12 m/s'}</span>
            </div>
          </div>
        </div>
        <div style={{padding:'0 0 24px'}}>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading?'Hesaplanıyor...':'⚙ Salyangoz Hesapla'}
          </button>
        </div>
      </form>

      {results && (
        <>
          <ResultsPanel results={results} moduleName="Salyangoz" projectName={projectName} />
          {results.sectionTable && results.sectionTable.length > 0 && (
            <div className="form-section" style={{marginTop:16}}>
              <div className="form-section-title">Kesit Tablosu — θ Açısına Göre (Başeşme Eşitlik 94–98a)</div>
              <div style={{overflowX:'auto'}}>
                <table style={{width:'100%',borderCollapse:'collapse',fontSize:12,fontFamily:'var(--font-mono)'}}>
                  <thead>
                    <tr style={{background:'rgba(55,138,221,0.12)',textAlign:'center'}}>
                      {['Kesit','θ (°)','Q_θ (m³/s)','Alan (m²)','D kesit (mm)','D₅ dış (mm)'].map(h=>(
                        <th key={h} style={{padding:'8px 6px',borderBottom:'2px solid rgba(55,138,221,0.3)'}}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.sectionTable.map((row,i)=>(
                      <tr key={i} style={{background:i%2===0?'rgba(55,138,221,0.04)':'transparent',textAlign:'center'}}>
                        <td style={{padding:'6px',fontWeight:600,color:'var(--color-primary)'}}>{row.section}</td>
                        <td style={{padding:'6px'}}>{row.angle_deg}°</td>
                        <td style={{padding:'6px'}}>{row.Q_rem}</td>
                        <td style={{padding:'6px'}}>{row.area}</td>
                        <td style={{padding:'6px',fontWeight:600}}>{row.D_section}</td>
                        <td style={{padding:'6px',fontWeight:600,color:'var(--color-primary)'}}>{row.D_total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
