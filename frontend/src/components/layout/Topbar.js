import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { saveProject, listProjects, loadProject } from '../../utils/api';

const PAGE_LABELS = {
  dashboard:   'Gösterge Paneli',
  turbine:     'Türbin',
  generator:   'Senkron Generatör',
  excitation:  'İkaz Sistemi',
  transformer: 'Güç Trafosu',
  insulation:  'İzolasyon Koordinasyonu',
  auxiliary:   'Yardımcı Servis',
  governor:    'Hız Regülatörü'
};

export default function Topbar({ projectName, setProjectName, activePage }) {
  const [saving,    setSaving]    = useState(false);
  const [showLoad,  setShowLoad]  = useState(false);
  const [projects,  setProjects]  = useState([]);

  const handleSave = async () => {
    if (!projectName.trim()) { toast.error('Proje adı giriniz'); return; }
    setSaving(true);
    try {
      await saveProject({ projectName, modules: {} });
      toast.success('"' + projectName + '" kaydedildi');
    } catch (e) {
      toast.error(e.message);
    } finally { setSaving(false); }
  };

  const handleLoadOpen = async () => {
    try {
      const res = await listProjects();
      setProjects(res.projects || []);
      setShowLoad(true);
    } catch { toast.error('Projeler yüklenemedi'); }
  };

  const handleLoadSelect = async (name) => {
    try {
      await loadProject(name);
      setProjectName(name);
      setShowLoad(false);
      toast.success('"' + name + '" yüklendi');
    } catch { toast.error('Proje yüklenemedi'); }
  };

  return (
    <header className="topbar">
      <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--gray-800)', marginRight: 8 }}>
        {PAGE_LABELS[activePage] || activePage}
      </span>

      <div style={{ width: 1, height: 20, background: 'var(--gray-200)' }} />

      <div className="project-bar">
        <span className="project-bar-label">Proje:</span>
        <input
          className="project-input"
          value={projectName}
          onChange={e => setProjectName(e.target.value)}
          placeholder="Proje adı..."
        />
      </div>

      {/* Tasarımcı rozeti */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '5px 12px',
        background: 'var(--blue-50)',
        border: '1px solid var(--blue-200)',
        borderRadius: '20px',
        whiteSpace: 'nowrap',
        marginLeft: 'auto'
      }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
          stroke="var(--blue-600)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
        <span style={{ fontSize: '11px', color: 'var(--blue-800)', fontWeight: '600' }}>
          Tasarım: Dr. Soner ASLAN
        </span>
      </div>

      <button className="btn btn-secondary btn-sm" onClick={handleLoadOpen}>Yükle</button>
      <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
        {saving
          ? <span className="spinner" style={{ borderTopColor: '#fff', borderColor: 'rgba(255,255,255,0.3)' }} />
          : null}
        Kaydet
      </button>

      {showLoad && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200
        }}
          onClick={() => setShowLoad(false)}
        >
          <div style={{
            background: '#fff', borderRadius: 12, padding: '1.5rem',
            minWidth: 320, maxWidth: 420, width: '90%'
          }}
            onClick={e => e.stopPropagation()}
          >
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Proje Yükle</h3>
            {projects.length === 0
              ? <p style={{ fontSize: 13, color: 'var(--gray-600)' }}>Kayıtlı proje bulunamadı.</p>
              : projects.map(p => (
                <button key={p.name}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left',
                    padding: '9px 12px', borderRadius: 8, border: '1px solid var(--gray-200)',
                    marginBottom: 6, background: '#fff', cursor: 'pointer', fontSize: 13
                  }}
                  onMouseOver={e  => e.currentTarget.style.background = 'var(--gray-50)'}
                  onMouseOut={e   => e.currentTarget.style.background = '#fff'}
                  onClick={() => handleLoadSelect(p.name)}
                >
                  <span style={{ fontWeight: 500 }}>{p.name}</span>
                  <span style={{ fontSize: 11, color: 'var(--gray-400)', marginLeft: 8 }}>
                    {new Date(p.savedAt).toLocaleString('tr-TR')}
                  </span>
                </button>
              ))
            }
            <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }}
              onClick={() => setShowLoad(false)}>Kapat</button>
          </div>
        </div>
      )}
    </header>
  );
}
