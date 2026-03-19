import React from 'react';

const MODULES = [
  { id:'intake',      label:'Su Alma & Izgara',    color:'#0E7FBF', std:'Başeşme s.155' },
  { id:'turbine',     label:'Türbin',              color:'#378ADD', std:'IEC 60193'     },
  { id:'spiralcase',  label:'Salyangoz',           color:'#1A6FAF', std:'Başeşme s.302' },
  { id:'drafttube',   label:'Emme Borusu',         color:'#1D6FA4', std:'Ch.15'         },
  { id:'generator',   label:'Senkron Generatör',   color:'#1D9E75', std:'IEC 60034'     },
  { id:'excitation',  label:'İkaz Sistemi',        color:'#EF9F27', std:'IEEE 421.5'    },
  { id:'transformer', label:'Güç Trafosu',         color:'#7F77DD', std:'IEC 60076'     },
  { id:'insulation',  label:'İzolasyon Koor.',     color:'#D4537E', std:'IEC 60071'     },
  { id:'auxiliary',   label:'Yardımcı Servis',     color:'#639922', std:'IEC 60364'     },
  { id:'governor',    label:'Hız Regülatörü',      color:'#BA7517', std:'IEC 61362'     },
  { id:'powerhouse',  label:'Santral Binası',      color:'#7E5AAB', std:'Başeşme s.133' },
];

export default function Sidebar({ activePage, onNavigate }) {
  return (
    <nav className="sidebar">
      <div className="sidebar-logo">
        <h1>HES TASARIM</h1>
        <p>Ekipman Mühendisliği Platformu</p>
      </div>
      <div className="sidebar-section-label">Genel</div>
      <button className={'nav-item'+(activePage==='dashboard'?' active':'')} onClick={()=>onNavigate('dashboard')}>
        <span className="nav-dot" style={{background:'#85B7EB'}}/>
        <span className="nav-label">Gösterge Paneli</span>
      </button>
      <div className="sidebar-section-label">Modüller</div>
      {MODULES.map(m=>(
        <button key={m.id} className={'nav-item'+(activePage===m.id?' active':'')} onClick={()=>onNavigate(m.id)}>
          <span className="nav-dot" style={{background:m.color}}/>
          <span className="nav-label">{m.label}</span>
          <span className="nav-badge">{m.std}</span>
        </button>
      ))}
      <div className="sidebar-footer">
        <div style={{marginBottom:'10px',padding:'10px',background:'rgba(255,255,255,0.06)',borderRadius:'8px',borderLeft:'3px solid rgba(133,183,235,0.6)'}}>
          <div style={{fontSize:'9px',color:'rgba(255,255,255,0.4)',letterSpacing:'0.08em',textTransform:'uppercase',marginBottom:'4px'}}>Tasarım</div>
          <div style={{fontSize:'12px',color:'rgba(255,255,255,0.9)',fontWeight:'600'}}>Dr. Soner ASLAN</div>
        </div>
        <div style={{fontSize:'10px',color:'rgba(255,255,255,0.28)'}}>
          HES Platform v2.0<br/>Logan &amp; Roy (2003)<br/>Başeşme (2003)
        </div>
      </div>
    </nav>
  );
}
