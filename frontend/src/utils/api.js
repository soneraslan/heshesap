import axios from 'axios';

// Backend her zaman 5000 portunda çalışır
const BASE = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: BASE,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  res => res.data,
  err => {
    let msg = 'Sunucuya ulaşılamıyor';
    if (err.response) {
      msg = err.response.data?.message || `HTTP ${err.response.status}`;
    } else if (err.request) {
      msg = 'Backend çalışmıyor — BASLAT.bat ile başlatın (port 5000)';
    }
    return Promise.reject(new Error(msg));
  }
);

export const calculateTurbine     = data => api.post('/turbine/calculate',    data);
export const calculateGenerator   = data => api.post('/generator/calculate',  data);
export const calculateExcitation  = data => api.post('/excitation/calculate', data);
export const calculateTransformer = data => api.post('/transformer/calculate',data);
export const calculateInsulation  = data => api.post('/insulation/calculate', data);
export const calculateAuxiliary   = data => api.post('/auxiliary/calculate',  data);
export const calculateGovernor    = data => api.post('/governor/calculate',   data);
export const calculateDraftTube   = data => api.post('/drafttube/calculate',  data);
export const calculateSpiralCase  = data => api.post('/spiralcase/calculate', data);
export const calculatePowerhouse  = data => api.post('/powerhouse/calculate', data);
export const calculateIntake      = data => api.post('/intake/calculate',     data);

export const exportPDF   = data => axios.post(`${BASE}/export/pdf`,   data, { responseType: 'blob' });
export const exportExcel = data => axios.post(`${BASE}/export/excel`, data, { responseType: 'blob' });
export const saveToFolder = data => api.post('/export/folder', data);

export const saveProject   = data => api.post('/project', data);
export const loadProject   = name => api.get(`/project/${name}`);
export const listProjects  = ()   => api.get('/project');
export const deleteProject = name => api.delete(`/project/${name}`);

export const downloadBlob = (blobData, filename) => {
  const url  = URL.createObjectURL(new Blob([blobData]));
  const link = document.createElement('a');
  link.href  = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export default api;
