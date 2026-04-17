import { useState, useEffect } from 'react';
import { Property, properties as seedData } from '../data/mockData';

const STORAGE_KEY = 'daikan_admin_properties';
const SYNC_KEY = 'daikan_sync_version';

export default function DebugPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [storageData, setStorageData] = useState<any>(null);
  const [syncVersion, setSyncVersion] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [eventLog, setEventLog] = useState<string[]>([]);

  const addLog = (msg: string) => {
    setEventLog(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 9)]);
  };

  const loadData = () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const sync = localStorage.getItem(SYNC_KEY);
      setProperties(stored ? JSON.parse(stored) : seedData);
      setStorageData(stored ? JSON.parse(stored) : null);
      setSyncVersion(sync);
      setLastUpdate(new Date());
      addLog(`Loaded data: ${stored ? 'from storage' : 'seed data'}`);
    } catch (e: any) {
      addLog(`Error: ${e.message}`);
    }
  };

  useEffect(() => {
    // 初始加载
    loadData();

    // 监听 storage 事件
    const handleStorage = (e: StorageEvent) => {
      addLog(`Storage event: ${e.key} changed`);
      loadData();
    };
    window.addEventListener('storage', handleStorage);

    // 监听自定义事件
    const handleCustom = () => {
      addLog('Custom event: daikan_data_updated');
      loadData();
    };
    window.addEventListener('daikan_data_updated', handleCustom);

    // 定时检查
    const interval = setInterval(() => {
      addLog('Timer tick - checking data...');
      loadData();
    }, 3000);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('daikan_data_updated', handleCustom);
      clearInterval(interval);
    };
  }, []);

  const triggerSync = () => {
    localStorage.setItem(SYNC_KEY, Date.now().toString());
    addLog('Manually triggered sync');
  };

  const addTestProperty = () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const props: Property[] = stored ? JSON.parse(stored) : seedData;
    const newProp: Property = {
      id: Math.max(0, ...props.map(p => p.id)) + 1,
      title: `测试房源 ${Date.now()}`,
      price: Math.floor(Math.random() * 100) + 50,
      unit: '万',
      type: '二手房',
      district: '船营区',
      community: '测试小区',
      address: '测试地址',
      area: 100,
      layout: '2室1厅',
      floor: '中楼层',
      orientation: '南',
      decoration: '精装',
      elevator: '有',
      images: [],
      tags: [],
      description: '测试描述',
      features: [],
      contact: { name: '测试', phone: '13800138000' }
    };
    const updated = [newProp, ...props];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    localStorage.setItem(SYNC_KEY, Date.now().toString());
    addLog('Added test property');
    loadData();
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">🔧 数据同步调试页面</h1>

        {/* 状态面板 */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="text-sm text-gray-400">房源数量</div>
            <div className="text-3xl font-bold">{properties.length}</div>
          </div>
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="text-sm text-gray-400">Sync Version</div>
            <div className="text-lg font-mono truncate">{syncVersion || 'null'}</div>
          </div>
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="text-sm text-gray-400">最后更新</div>
            <div className="text-lg">{lastUpdate.toLocaleTimeString()}</div>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={loadData}
            className="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            🔄 刷新数据
          </button>
          <button
            onClick={triggerSync}
            className="px-4 py-2 bg-green-600 rounded-lg hover:bg-green-700"
          >
            📡 触发同步
          </button>
          <button
            onClick={addTestProperty}
            className="px-4 py-2 bg-purple-600 rounded-lg hover:bg-purple-700"
          >
            ➕ 添加测试房源
          </button>
        </div>

        {/* 事件日志 */}
        <div className="bg-gray-800 rounded-lg p-4 mb-6">
          <h2 className="font-bold mb-2">📋 事件日志</h2>
          <div className="font-mono text-sm space-y-1">
            {eventLog.map((log, i) => (
              <div key={i} className={i === 0 ? 'text-green-400' : 'text-gray-400'}>
                {log}
              </div>
            ))}
          </div>
        </div>

        {/* 最新房源 */}
        <div className="bg-gray-800 rounded-lg p-4">
          <h2 className="font-bold mb-2">🏠 最新房源 (前5条)</h2>
          <div className="space-y-2">
            {properties.slice(0, 5).map(p => (
              <div key={p.id} className="flex justify-between items-center bg-gray-700 rounded p-2">
                <span>#{p.id} {p.title}</span>
                <span className="text-gray-400">{p.price}{p.unit}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 使用说明 */}
        <div className="mt-6 text-gray-400 text-sm">
          <p>1. 打开这个调试页面，观察事件日志</p>
          <p>2. 另开标签页打开管理后台，添加房源</p>
          <p>3. 观察本页面是否收到 storage 事件</p>
        </div>
      </div>
    </div>
  );
}
