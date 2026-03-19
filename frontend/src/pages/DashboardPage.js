import React from 'react';

const MODULES = [
  { id:'turbine',     label:'Türbin',           std:'IEC 60193',  color:'#185FA5', bg:'#E6F1FB',
    desc:'Francis/Kaplan/Pelton. Runner çapı, hız üçgeni, Thoma σ vs σ_c kavitasyon.' },
  { id:'drafttube',   label:'Draft Tüp',         std:'Ch.15',      color:'#1D6FA4', bg:'#EBF4FB',
    desc:'4 tip emme borusu: difüzyon verimi, geometri, kavitasyon σ, basınç kazancı.' },
  { id:'generator',   label:'Senkron Generatör', std:'IEC 60034',  color:'#0F6E56', bg:'#E1F5EE',
    desc:'Boldea SG2 Ch.7: sarım faktörü, geometri, reaktans Xd/Xq, SCR, demir+bakır kayıpları.' },
  { id:'excitation',  label:'İkaz Sistemi',       std:'IEEE 421.5', color:'#854F0B', bg:'#FAEEDA',
    desc:'AVR PI ayarı, tavan gerilimi, VRR/HIR, tiristor, de-ikaz süresi.' },
  { id:'transformer', label:'Güç Trafosu',        std:'IEC 60076',  color:'#533AB7', bg:'#EEEDFE',
    desc:'Nominal akımlar, empedans, verim, derating (rakım + sıcaklık).' },
  { id:'insulation',  label:'İzolasyon Koor.',    std:'IEC 60071',  color:'#993556', bg:'#FBEAF0',
    desc:'BIL/SIL, parafudr koruma seviyesi, hava boşluğu mesafeleri, rakım düzeltmesi.' },
  { id:'auxiliary',   label:'Yardımcı Servis',    std:'IEC 60364',  color:'#3B6D11', bg:'#EAF3DE',
    desc:'AC/DC yardımcı tablo, UPS, akü kapasitesi ve yedekleme süresi hesabı.' },
  { id:'governor',    label:'Hız Regülatörü',     std:'IEC 61362',  color:'#BA7517', bg:'#FEF3DC',
    desc:'PID kazançları (Kp, Ki, Kd), stabilite kriteri Tw/2H, su darbesi analizi.' },
];

const REFS = [
  { tag: 'Logan & Roy (2003)',   desc: 'Handbook of Turbomachinery Ch.15 — Brown & Whippen yöntemi, Francis/Kaplan/Pelton geometrisi' },
  { tag: 'Başeşme H. (2003)',    desc: 'Hidroelektrik Santrallar ve HES Tesisleri — Türbin, emme borusu, salyangoz formülleri' },
  { tag: 'Boldea SG2 (2016)',    desc: 'Synchronous Generators 2nd Ed. Ch.7 — Stator/rotor tasarımı, Esson sabiti' },
  { tag: 'Pyrhönen (2009)',      desc: 'Design of Rotating Electrical Machines — Tablo 6.1–6.2 akı yoğunlukları' },
  { tag: 'Boldea SG1 (2006)',    desc: 'Synchronous Generators — Ch.4 Xd/Xq senkron reaktansları' },
  { tag: 'Li Jicheng (2019)',    desc: 'Modern Excitation Systems, Wiley — Ch.4–14 AVR ve tiristor' },
  { tag: 'IEC 60193',            desc: 'Hydraulic turbines — Acceptance tests, performans garantileri' },
  { tag: 'IEEE 421.5',           desc: 'AVR parametre sınırları ve HIR tanımı' },
];

export default function DashboardPage({ onNavigate }) {
  return (
    <div>
      <div className="page-header">
        <h2>HES Ekipman Tasarım Platformu v2.0</h2>
        <p>Endüstriyel standartlar ve akademik kaynaklar referanslı modüler mühendislik hesap sistemi</p>
      </div>

      {/* Modül kartları */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:12, marginBottom:'2rem' }}>
        {MODULES.map(m => (
          <div key={m.id} style={{
            background: m.bg, borderRadius:10, padding:'14px 16px',
            border:`1.5px solid ${m.color}22`, cursor:'pointer',
            transition:'box-shadow 0.15s, transform 0.15s'
          }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow=`0 4px 16px ${m.color}33`; e.currentTarget.style.transform='translateY(-2px)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow=''; e.currentTarget.style.transform=''; }}
          >
            <div style={{ fontSize:10, fontWeight:700, letterSpacing:'0.08em', color:m.color, textTransform:'uppercase', marginBottom:4 }}>
              {m.std}
            </div>
            <div style={{ fontSize:14, fontWeight:700, color:m.color, marginBottom:6 }}>{m.label}</div>
            <div style={{ fontSize:11, color:'#445', lineHeight:1.5 }}>{m.desc}</div>
          </div>
        ))}
      </div>

      {/* Kaynaklar */}
      <div style={{ background:'#F4F7FB', borderRadius:10, padding:'16px 20px', marginBottom:'1.5rem' }}>
        <div style={{ fontSize:11, fontWeight:700, color:'#185FA5', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:10 }}>
          Akademik & Teknik Kaynaklar
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:8 }}>
          {REFS.map((r,i) => (
            <div key={i} style={{ display:'flex', gap:8, alignItems:'flex-start' }}>
              <span style={{
                display:'inline-block', background:'#185FA5', color:'#fff',
                borderRadius:4, padding:'2px 7px', fontSize:10, fontWeight:700,
                whiteSpace:'nowrap', flexShrink:0, marginTop:1
              }}>{r.tag}</span>
              <span style={{ fontSize:11, color:'#556', lineHeight:1.5 }}>{r.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Kullanım notu */}
      <div style={{ background:'#FFFBEA', border:'1px solid #F0C040', borderRadius:8, padding:'12px 16px', fontSize:12, color:'#7A5F00' }}>
        <strong>Kullanım:</strong> Sol menüden bir modül seçin → parametreleri girin → "Hesapla" butonuna tıklayın.
        Sonuçlar CSV, Excel veya PDF olarak dışa aktarılabilir. Proje adı girilerek tüm modül sonuçları kaydedilebilir.
      </div>
    </div>
  );
}
