import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { exportPDF, exportExcel, downloadBlob } from '../../utils/api';

export default function ResultsPanel({ results, moduleName, projectName }) {
  const [exporting, setExporting] = useState(null);

  if (!results) return null;

  const { results: data = {}, warnings = [] } = results;
  const entries = Object.entries(data);

  const handleExport = async (type) => {
    setExporting(type);
    try {
      const payload = {
        projectName: projectName || 'HES Projesi',
        moduleName,
        results: data
      };

      if (type === 'pdf') {
        const res = await exportPDF(payload);
        // api.js artık tüm response objesini döndürüyor, bu yüzden res.data kullanmalıyız
        downloadBlob(res.data, (projectName || 'HES') + '_' + moduleName + '.pdf');
        toast.success('PDF indirildi');

      } else if (type === 'excel') {
        const res = await exportExcel(payload);
        downloadBlob(res.data, (projectName || 'HES') + '_' + moduleName + '.xlsx');
        toast.success('Excel indirildi');

      } else if (type === 'csv') {
        const rows = entries.map(function(entry) {
          var v     = entry[1];
          var label = (v.label || '').replace(/<[^>]+>/g, '');
          var value = v.value !== undefined ? String(v.value) : '';
          var unit  = v.unit  || '';
          return '"' + label + '","' + value + '","' + unit + '"';
        });
        var csv  = '\uFEFF' + 'Parametre,Deger,Birim\n' + rows.join('\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        downloadBlob(blob, (projectName || 'HES') + '_' + moduleName + '.csv');
        toast.success('CSV indirildi');
      }

    } catch (e) {
      toast.error('Disа aktarma hatasi: ' + e.message);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div>
      <div className="results-container">
        <div className="results-header">
          <span className="results-title">{moduleName} — Tasarim Sonuclari</span>
          <div className="results-actions">
            {['pdf', 'excel', 'csv'].map(function(t) {
              return (
                <button
                  key={t}
                  className="results-action-btn"
                  onClick={function() { handleExport(t); }}
                  disabled={!!exporting}
                >
                  {exporting === t
                    ? <span className="spinner" style={{ display: 'inline-block', width: 12, height: 12 }} />
                    : t.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        <div className="results-grid">
          {entries.map(function(entry) {
            var key  = entry[0];
            var item = entry[1];
            var label = (item.label || key).replace(/<[^>]+>/g, '');
            return (
              <div className="result-cell" key={key}>
                <div className="result-label">{label}</div>
                <div>
                  <span className="result-value">{item.value}</span>
                  {item.unit && <span className="result-unit">{item.unit}</span>}
                </div>
                {item.ok === true  && <div className="result-note-ok">Uygun</div>}
                {item.ok === false && <div className="result-note-warn">Kontrol Et</div>}
              </div>
            );
          })}
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="warnings-banner" style={{ marginTop: '0.875rem' }}>
          <div className="warnings-banner-title">Uyarilar</div>
          <ul>
            {warnings.map(function(w, i) {
              return <li key={i}>{w}</li>;
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
