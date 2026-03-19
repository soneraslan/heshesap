import React from 'react';

export default function ModuleHeader({ icon, title, description, badges = [], color = '#E6F1FB' }) {
  return (
    <div className="card-header card" style={{ marginBottom: '1.25rem' }}>
      <div className="module-icon-box" style={{ background: color }}>
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <div className="card-title">{title}</div>
        <div className="card-subtitle">{description}</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          {badges.map((b, i) => (
            <span key={i} className={`badge badge-${b.color || 'blue'}`}>{b.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
