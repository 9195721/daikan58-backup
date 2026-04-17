import { useState, useEffect } from 'react';
import { X, User, Phone, MessageCircle, Home, Building2 } from 'lucide-react';
import { Property, properties as seedData } from '../data/mockData';

interface OwnerInfo {
  id: number;
  name: string;
  phone: string;
  wechat: string;
  propertyTitle: string;
  propertyId?: number;
  district: string;
  notes: string;
  createdAt: string;
}

const OWNER_STORAGE_KEY = 'daikan_admin_owners';

// 加载房主数据
function loadOwners(): OwnerInfo[] {
  try {
    const stored = localStorage.getItem(OWNER_STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch { /* ignore */ }
  return [];
}

// 保存房主数据
function saveOwners(owners: OwnerInfo[]) {
  localStorage.setItem(OWNER_STORAGE_KEY, JSON.stringify(owners));
}

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function OwnerRegister({ onClose, onSuccess }: Props) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    wechat: '',
    propertyTitle: '',
    propertyId: undefined as number | undefined,
    district: '船营区',
    notes: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [owners, setOwners] = useState<OwnerInfo[]>([]);
  const [showList, setShowList] = useState(false);

  useEffect(() => {
    setOwners(loadOwners());
  }, []);

  const districts = ['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市', '蛟河市'];

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = '请输入房主姓名';
    if (!form.phone.trim()) e.phone = '请输入联系电话';
    else if (!/^1[3-9]\d{9}$/.test(form.phone)) e.phone = '请输入正确的手机号';
    if (!form.propertyTitle.trim()) e.propertyTitle = '请输入房屋信息';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const newOwner: OwnerInfo = {
      id: Date.now(),
      name: form.name,
      phone: form.phone,
      wechat: form.wechat,
      propertyTitle: form.propertyTitle,
      propertyId: form.propertyId,
      district: form.district,
      notes: form.notes,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const updated = [newOwner, ...owners];
    setOwners(updated);
    saveOwners(updated);
    onSuccess();
    onClose();
  };

  const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500';
  const labelCls = 'block text-xs font-medium text-gray-600 mb-1';

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <User size={20} className="text-primary-600" />
            房主登记
          </h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="p-6">
          {showList ? (
            // 房主列表
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-800">已登记房主 ({owners.length})</h3>
                <button onClick={() => setShowList(false)} className="text-sm text-primary-600 hover:underline">
                  返回登记
                </button>
              </div>
              {owners.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <User size={40} className="mx-auto mb-2 opacity-50" />
                  <p>暂无登记记录</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {owners.map(owner => (
                    <div key={owner.id} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-medium text-gray-800">{owner.name}</div>
                          <div className="text-xs text-gray-400 mt-0.5">{owner.district}</div>
                        </div>
                        <div className="flex gap-2">
                          <a href={`tel:${owner.phone}`} className="p-1.5 bg-green-100 text-green-600 rounded-lg">
                            <Phone size={14} />
                          </a>
                          {owner.wechat && (
                            <a href={`javascript:alert('微信号: ${owner.wechat}')`} className="p-1.5 bg-blue-100 text-blue-600 rounded-lg">
                              <MessageCircle size={14} />
                            </a>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 text-sm text-gray-600 flex items-center gap-1">
                        <Home size={12} />
                        {owner.propertyTitle}
                      </div>
                      {owner.wechat && (
                        <div className="mt-1 text-xs text-gray-400">微信: {owner.wechat}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            // 登记表单
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={labelCls}>房主姓名 *</label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className={inputCls}
                  placeholder="输入房主姓名"
                />
                {errors.name && <p className="text-xs text-red-500 mt-0.5">{errors.name}</p>}
              </div>

              <div>
                <label className={labelCls}>联系电话 *</label>
                <input
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  className={inputCls}
                  placeholder="输入手机号码"
                  type="tel"
                />
                {errors.phone && <p className="text-xs text-red-500 mt-0.5">{errors.phone}</p>}
              </div>

              <div>
                <label className={labelCls}>微信号</label>
                <input
                  value={form.wechat}
                  onChange={e => setForm(f => ({ ...f, wechat: e.target.value }))}
                  className={inputCls}
                  placeholder="选填，方便联系"
                />
              </div>

              <div>
                <label className={labelCls}>房屋信息 *</label>
                <input
                  value={form.propertyTitle}
                  onChange={e => setForm(f => ({ ...f, propertyTitle: e.target.value }))}
                  className={inputCls}
                  placeholder="如：江湾城 3室2厅"
                />
                {errors.propertyTitle && <p className="text-xs text-red-500 mt-0.5">{errors.propertyTitle}</p>}
              </div>

              <div>
                <label className={labelCls}>所在区域</label>
                <select
                  value={form.district}
                  onChange={e => setForm(f => ({ ...f, district: e.target.value }))}
                  className={inputCls}
                >
                  {districts.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              <div>
                <label className={labelCls}>备注</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  className={inputCls + ' resize-none'}
                  rows={2}
                  placeholder="其他备注信息（选填）"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowList(true)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
                >
                  查看已登记 ({owners.length})
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700"
                >
                  确认登记
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
