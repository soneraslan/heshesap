import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { calculateDraftTube } from '../utils/api';
import ModuleHeader from '../components/common/ModuleHeader';
import ResultsPanel from '../components/common/ResultsPanel';

export default function DraftTubePage({ projectName }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { turbineType: 'francis', draftTubeType: 'straight', submergenceHs: 3.5 }
  });
  const dtType = watch('draftTubeType');

  const dtDesc = {
    straight:   'Düz konik — η≈85%. Francis, düşük Ns. Merkezi konik yok.',
    hydracone:  'Moody hydracone — η≈85%. Merkezi koni var, whirl bileşenli akışa uygun.',
    elbow:      'Dirsekli — η≈60%. Yer kısıtı varsa tercih edilir.',
    rect_elbow: 'Dikdörtgen çıkışlı dirsekli — η≈60%. Geniş kanal bağlantısı için.'
  };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const res = await calculateDraftTube(data);
      setResults(res);
      toast.success('Hesaplama tamamlandi');
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Draft Tüp (Emme Borusu) Tasarım Modülü</h2>
        <p>Handbook of Turbomachinery Ch.15, s.899–902 — Murty yöntemi</p>
      </div>
      <ModuleHeader
        icon={
          <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
            <path d="M14 8 L30 8 L34 36 L10 36 Z" stroke="#185FA5" strokeWidth="1.6" fill="none" strokeLinejoin="round"/>
            <line x1="22" y1="8" x2="22" y2="36" stroke="#185FA5" strokeWidth="1" strokeDasharray="3 2"/>
            <path d="M10 36 L34 36" stroke="#185FA5" strokeWidth="2" strokeLinecap="round"/>
            <path d="M14 16 L30 16" stroke="#85B7EB" strokeWidth="1" strokeDasharray="2 2"/>
            <path d="M12 24 L32 24" stroke="#85B7EB" strokeWidth="1" strokeDasharray="2 2"/>
            <text x="22" y="30" textAnchor="middle" fontSize="7" fill="#185FA5" fontWeight="500">DRAFT TUBE</text>
          </svg>
        }
        color="#E6F1FB"
        title="Draft Tüp Hesap Motoru"
        description="4 tip draft tüp (düz konik, hydracone, dirsekli, dikdörtgen çıkışlı) için verim, basınç kazancı, kavitasyon kontrolü ve geometri hesabı. Difüzör açısı <10° şartı kontrol edilir."
        badges={[{label:'Murty (2003)',color:'blue'},{label:'Jagdish Lal',color:'blue'},{label:'Eq.16-18',color:'blue'},{label:'IEC 60193',color:'blue'}]}
      />

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-section">
          <div className="form-section-title"><span className="step-num">1</span>Sistem Parametreleri</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Türbin Tipi</label>
              <select className="field-select" {...register('turbineType')}>
                <option value="francis">Francis</option>
                <option value="kaplan">Kaplan</option>
              </select>
              <span className="field-hint">Pelton için draft tüp gerekmez</span>
            </div>
            <div className="field-group">
              <label className="field-label">Net Düşü H (m)</label>
              <input className={`field-input ${errors.netHead ? 'error' : ''}`}
                type="number" step="0.5" placeholder="ör. 80"
                {...register('netHead', { required: true, min: 1 })} />
              {errors.netHead && <span className="field-error">Zorunlu alan</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Türbin Çıkış Hızı V<sub>e</sub> (m/s)</label>
              <input className={`field-input ${errors.exitVelocity ? 'error' : ''}`}
                type="number" step="0.1" placeholder="ör. 6.5"
                {...register('exitVelocity', { required: true, min: 0.5 })} />
              <span className="field-hint">Runner çıkış hızı (türbin hesabından alın)</span>
              {errors.exitVelocity && <span className="field-error">Zorunlu alan</span>}
            </div>
            <div className="field-group">
              <label className="field-label">Kurulum Yüksekliği H<sub>s</sub> (m)</label>
              <input className="field-input" type="number" step="0.1" placeholder="ör. 3.5"
                {...register('submergenceHs', { required: true })} />
              <span className="field-hint">Draft tüp girişi ile tahliye kanalı arası yükseklik</span>
            </div>
          </div>
        </div>

        <div className="form-section">
          <div className="form-section-title"><span className="step-num">2</span>Draft Tüp Tipi ve Geometri</div>
          <div className="fields-grid">
            <div className="field-group">
              <label className="field-label">Draft Tüp Tipi</label>
              <select className="field-select" {...register('draftTubeType')}>
                <option value="straight">Düz Konik (Straight Divergent)</option>
                <option value="hydracone">Hydracone / Moody Borusu</option>
                <option value="elbow">Dirsekli (Elbow)</option>
                <option value="rect_elbow">Dikdörtgen Çıkışlı Dirsekli</option>
              </select>
              <span className="field-hint" style={{ color: 'var(--blue-600)' }}>{dtDesc[dtType]}</span>
            </div>
            <div className="field-group">
              <label className="field-label">Debi Q (m³/s)</label>
              <input className="field-input" type="number" step="0.1" placeholder="ör. 25"
                {...register('flowRate', { required: true, min: 0.1 })} />
            </div>
            <div className="field-group">
              <label className="field-label">Runner Çapı D (m) — Opsiyonel</label>
              <input className="field-input" type="number" step="0.01" placeholder="ör. 2.8"
                {...register('runnerDiameter')} />
              <span className="field-hint">Boş bırakılırsa Q ve Ve'den hesaplanır</span>
            </div>
          </div>
        </div>

        <div className="action-row">
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading && <span className="spinner" />}
            {loading ? 'Hesaplaniyor...' : 'Hesapla →'}
          </button>
          <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>
            Kaynak: Murty (2003) s.899–902 + Jagdish Lal [9]
          </span>
        </div>
      </form>
      <ResultsPanel results={results} moduleName="Draft Tüp" projectName={projectName} />
    </div>
  );
}
