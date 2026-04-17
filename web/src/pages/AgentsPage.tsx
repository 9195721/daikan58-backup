import { useState } from 'react';
import { Star, Phone, MessageCircle, BadgeCheck, Award, TrendingUp, MapPin } from 'lucide-react';
import { agents } from '../data/mockData';

const mainDistricts = ['全部', '船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区'];

export default function AgentsPage() {
  const [selectedDistrict, setSelectedDistrict] = useState('全部');

  const filtered = selectedDistrict === '全部'
    ? agents
    : agents.filter(a => a.district === selectedDistrict);

  // 生成展示用的扩充经纪人数组（重复数据模拟多人）
  const displayAgents = [...filtered, ...filtered, ...filtered].slice(0, 12).map((a, i) => ({
    ...a,
    id: i + 1,
    name: a.name + (i >= filtered.length ? `（${i + 1}）` : ''),
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=jlagent${i + 10}`,
    dealCount: a.dealCount + i * 5,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">吉林市专业经纪人</h1>
        <p className="text-gray-500 mt-1">覆盖船营·昌邑·龙潭·丰满·高新·经开 全区域，实名认证，服务有保障</p>
      </div>

      {/* Stats Banners */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {[
          { icon: BadgeCheck, title: '实名认证', desc: '全部经纪人 100% 实名认证', color: 'bg-blue-600' },
          { icon: Award, title: '服务评分', desc: '吉林市平均评分 4.8 分', color: 'bg-orange-500' },
          { icon: TrendingUp, title: '本地成交', desc: '月均吉林市成交 50+ 套', color: 'bg-green-600' },
        ].map((item) => (
          <div key={item.title} className={`${item.color} text-white rounded-xl p-5 flex items-center gap-4`}>
            <item.icon size={36} className="opacity-80" />
            <div>
              <div className="font-bold text-lg">{item.title}</div>
              <div className="text-sm opacity-80">{item.desc}</div>
            </div>
          </div>
        ))}
      </div>

      {/* 区域筛选 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <MapPin size={15} className="text-primary-600" />
          <span className="text-sm font-medium text-gray-700">按区域筛选经纪人</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {mainDistricts.map((d) => (
            <button
              key={d}
              onClick={() => setSelectedDistrict(d)}
              className={`text-sm px-4 py-2 rounded-lg border transition-all ${
                selectedDistrict === d
                  ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                  : 'border-gray-200 text-gray-600 hover:border-primary-300 hover:text-primary-600'
              }`}
            >
              {d}
              {d !== '全部' && (
                <span className={`ml-1 text-xs ${selectedDistrict === d ? 'text-primary-200' : 'text-gray-400'}`}>
                  ({agents.filter(a => a.district === d).length}人)
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Agent Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {displayAgents.map((agent, idx) => (
          <div key={idx} className="card p-5">
            {/* Header */}
            <div className="flex items-center gap-3 mb-4">
              <div className="relative">
                <img
                  src={agent.avatar}
                  alt={agent.name}
                  className="w-16 h-16 rounded-full bg-gray-100"
                />
                <span className="absolute -bottom-1 -right-1 bg-primary-600 rounded-full p-0.5">
                  <BadgeCheck size={14} className="text-white" />
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-800 truncate">{agent.name}</h3>
                <span className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full">{agent.title}</span>
                <p className="text-xs text-gray-400 mt-1 truncate">{agent.company}</p>
              </div>
            </div>

            {/* District Badge */}
            <div className="flex items-center gap-1.5 mb-3 flex-wrap">
              <span className="flex items-center gap-1 text-xs px-2 py-0.5 bg-primary-50 text-primary-600 rounded-full border border-primary-100">
                <MapPin size={10} />{agent.district}
              </span>
              {['二手房', '新房', '租房'].slice(0, (idx % 3) + 1).map((s) => (
                <span key={s} className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">
                  {s}
                </span>
              ))}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2 mb-4 bg-gray-50 rounded-xl p-3">
              <div className="text-center">
                <div className="text-base font-bold text-gray-800">{agent.dealCount}</div>
                <div className="text-xs text-gray-400">成交套</div>
              </div>
              <div className="text-center border-x border-gray-200">
                <div className="flex items-center justify-center gap-0.5">
                  <Star size={12} className="text-yellow-400 fill-yellow-400" />
                  <span className="text-base font-bold text-gray-800">{agent.rating}</span>
                </div>
                <div className="text-xs text-gray-400">好评分</div>
              </div>
              <div className="text-center">
                <div className="text-base font-bold text-gray-800">{3 + (idx % 6)}年</div>
                <div className="text-xs text-gray-400">从业</div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <a
                href={`tel:${agent.phone}`}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 transition-colors"
              >
                <Phone size={14} />
                电话
              </a>
              <button className="flex-1 flex items-center justify-center gap-1.5 py-2 border border-primary-600 text-primary-600 text-sm rounded-lg hover:bg-primary-50 transition-colors">
                <MessageCircle size={14} />
                在线聊
              </button>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg">该区域暂无经纪人</p>
        </div>
      )}
    </div>
  );
}
