import { useNavigate } from 'react-router-dom';
import BatchImportModal from '../components/BatchImportModal';
import { Property } from '../data/mockData';

export default function ImportPage() {
  const navigate = useNavigate();

  const handleImport = (properties: Omit<Property, 'id'>[]) => {
    const existing = JSON.parse(localStorage.getItem('properties') || '[]');
    const newItems = properties.map((p, i) => ({
      ...p,
      id: `local_${Date.now()}_${i}`,
    }));
    const merged = [...newItems, ...existing];
    localStorage.setItem('properties', JSON.stringify(merged));
    // 通知其他页面刷新
    window.dispatchEvent(new Event('storage'));
    localStorage.setItem('properties_ts', String(Date.now()));
  };

  return (
    <BatchImportModal
      onImport={handleImport}
      onClose={() => navigate(-1)}
    />
  );
}
