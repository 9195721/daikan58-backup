import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import HeroSearch from '../components/HeroSearch';
import PropertyCard from '../components/PropertyCard';
import AgentCard from '../components/AgentCard';
import DemandCard from '../components/DemandCard';
import type { DemandItem } from '../components/DemandCard';


import { agents, communities, JL_DISTRICTS } from '../data/mockData';
import { communities as priceCommunities, PRICE_TIERS } from '../data/jilinCommunityPrices';
import { usePropertySync, loadProperties } from '../hooks/usePropertySync';
import { fetchCloudOwners, fetchCloudBuyers, uploadCloudOwners, uploadCloudBuyers } from '../services/cosService';
import { TrendingUp, TrendingDown, ArrowRight, ShieldCheck, Headphones, Award, Home, RefreshCw, X } from 'lucide-react';

export default function HomePage() {
  const navigate = useNavigate();
  
  // 使用同步钩子，自动监听数据变化
  const { properties, loading } = usePropertySync();
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [showOwnerRegister, setShowOwnerRegister] = useState(false);
  const [showBuyerRegister, setShowBuyerRegister] = useState(false);
  const [approvedDemands, setApprovedDemands] = useState<DemandItem[]>([]);

  // 手动刷新数据
  const handleManualRefresh = () => {
    setRefreshing(true);
    // 直接重新加载 localStorage 中的数据
    const newData = loadProperties();
    // 强制触发重新渲染
    setRefreshKey(k => k + 1);
    setTimeout(() => {
      setRefreshing(false);
      // 如果数据数量变化，强制刷新页面
      if (properties.length !== newData.length) {
        window.location.reload();
      }
    }, 800);
  };

  // 首页展示二手房（置顶优先，最多4条）
  const featuredProperties = properties
    .filter(p => p.type === '二手房')
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))
    .slice(0, 4);
  // 新楼盘推荐（置顶优先，最多4条）
  const newProperties = properties
    .filter(p => p.type === '新楼盘')
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))
    .slice(0, 4);
  // 租房（置顶优先，最多4条）
  const rentProperties = properties
    .filter(p => p.type === '租房')
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))
    .slice(0, 4);

  // 吉林市各区入口（只取市辖区+开发区）

  // 加载已审核通过的求购/求租委托
  useEffect(() => {
    const loadApprovedBuyers = async () => {
      try {
        const cloudBuyers = await fetchCloudBuyers();
        if (cloudBuyers && cloudBuyers.length > 0) {
          // 只展示 approved=true 的记录
          const approved = cloudBuyers
            .filter((b: any) => b.approved === true)
            .slice(0, 8); // 最多展示8条
          setApprovedDemands(approved);
        }
      } catch { /* ignore */ }
    };
    loadApprovedBuyers();
  }, []);
  const mainDistricts = JL_DISTRICTS.filter(d =>
    ['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区'].includes(d.value)
  );

  return (
    <div>
      {/* 调试：手动刷新按钮 */}
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={handleManualRefresh}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-full shadow-lg hover:bg-primary-700 transition-colors"
          title="刷新数据"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          <span className="text-sm font-medium">刷新数据</span>
        </button>
      </div>

      {/* Hero */}
      <HeroSearch />

      {/* 客服热线 */}
      <div className="max-w-7xl mx-auto px-4 mt-6 -mb-2">
        <a
          href="tel:18686321666"
          className="flex items-center justify-center gap-4 py-4 px-6 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl hover:from-green-100 hover:to-emerald-100 hover:border-green-300 transition-all hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 group"
        >
          <span className="text-2xl group-hover:animate-pulse">📞</span>
          <div className="flex flex-col">
            <span className="text-xs text-green-600 font-medium">客服热线 · 7×24小时在线</span>
            <span className="text-xl font-black text-green-700 tracking-widest">186-8632-1666</span>
          </div>
          <span className="ml-2 text-green-400 group-hover:text-green-600 transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </span>
        </a>
      </div>

      {/* 快速入口 */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 -mt-12 relative z-10">
          {[
            { icon: '🏠', label: '二手房', sub: '吉林市精选', path: '/list?type=二手房', color: 'border-blue-200' },
            { icon: '🔑', label: '租房', sub: '整租·合租', path: '/list?type=租房', color: 'border-green-200' },
            { icon: '🏪', label: '商铺', sub: '转让·出租', path: '/list?type=商铺', color: 'border-amber-200' },
            { icon: '💎', label: '新楼盘团购', sub: '享团购优惠', path: '/list?type=新楼盘', color: 'border-indigo-200' },
            { icon: '🏠', label: '房主租售登记', sub: '登记您的房源', action: 'register', color: 'border-red-200' },
            { icon: '📝', label: '租房买房登记', sub: '登记求购求租需求', action: 'buyerregister', color: 'border-purple-200' },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => {
                if (item.action === 'register') {
                  setShowOwnerRegister(true);
                } else if (item.action === 'buyerregister') {
                  setShowBuyerRegister(true);
                } else {
                  navigate(item.path!);
                }
              }}
              className={`flex items-center gap-3 p-4 rounded-xl border bg-white shadow-md hover:shadow-lg transition-all hover:-translate-y-0.5 ${item.color || ''}`}
            >
              <span className="text-3xl">{item.icon}</span>
              <div className="text-left">
                <div className="font-semibold text-gray-800">{item.label}</div>
                <div className="text-xs text-gray-400">{item.sub}</div>
              </div>
            </button>
          ))}
        </div>

      </div>

      {/* 新楼盘推荐 */}
      {newProperties.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-gray-800">新楼盘推荐</h2>
              <p className="text-sm text-gray-400 mt-0.5">团购优惠 · 限时特价 · 吉林市热盘</p>
            </div>
            <button
              onClick={() => navigate('/list?type=新楼盘')}
              className="flex items-center gap-1 text-indigo-600 text-sm hover:text-indigo-700"
            >
              查看全部 <ArrowRight size={16} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {newProperties.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        </section>
      )}

      {/* 二手房推荐 */}
      <section className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-gray-800">二手房推荐</h2>
            <p className="text-sm text-gray-400 mt-0.5">专业评估 · 真实成交价 · 吉林市全区</p>
          </div>
          <button
            onClick={() => navigate('/list?type=二手房')}
            className="flex items-center gap-1 text-primary-600 text-sm hover:text-primary-700"
          >
            查看全部 <ArrowRight size={16} />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredProperties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </section>

      {/* 求购/求租委托广场 */}
      {approvedDemands.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-gray-800">求购·求租委托</h2>
              <p className="text-sm text-gray-400 mt-0.5">真实需求 · 直接联系 · 快速成交</p>
            </div>
            <button
              onClick={() => setShowBuyerRegister(true)}
              className="flex items-center gap-1 text-purple-600 text-sm hover:text-purple-700"
            >
              我也要登记 <ArrowRight size={16} />
            </button>
          </div>
          {/* 横向滚动 */}
          <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1" style={{ scrollSnapType: 'x mandatory' }}>
            {approvedDemands.map((d, i) => (
              <div key={d.id} style={{ scrollSnapAlign: 'start', flexShrink: 0 }}>
                <DemandCard item={d} index={i} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 租房 */}
      <section className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-gray-800">租房精选</h2>
            <p className="text-sm text-gray-400 mt-0.5">整租·合租 · 品质生活</p>
          </div>
          <button
            onClick={() => navigate('/list?type=租房')}
            className="flex items-center gap-1 text-primary-600 text-sm hover:text-primary-700"
          >
            查看全部 <ArrowRight size={16} />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {rentProperties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </section>

      {/* 吉林市热门板块行情 */}
      <section className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-gray-800">吉林市热门板块行情</h2>
            <p className="text-sm text-gray-400 mt-0.5">实时小区均价 · 点击查看地图</p>
          </div>
          <button
            onClick={() => navigate('/pricemap')}
            className="flex items-center gap-1 text-primary-600 text-sm hover:text-primary-700 font-medium border border-primary-200 bg-primary-50 px-3 py-1.5 rounded-full hover:bg-primary-100 transition-all"
          >
            🗺️ 打开房价地图
          </button>
        </div>
        {/* 价格段图例 */}
        <div className="flex flex-wrap gap-2 mb-4">
          {PRICE_TIERS.map(tier => (
            <span key={tier.label} className={`text-xs px-2 py-1 rounded-full font-medium ${tier.bg}`}>
              {tier.label}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
          {priceCommunities.slice(0, 8).map((c, idx) => {
            const tier = PRICE_TIERS.find(t => c.pricePerSqm >= t.min && c.pricePerSqm < t.max) || PRICE_TIERS[PRICE_TIERS.length - 1];
            return (
              <div
                key={idx}
                className="card cursor-pointer group hover:shadow-lg transition-all hover:-translate-y-0.5"
                onClick={() => navigate('/pricemap')}
              >
                {/* 价格色块顶部 */}
                <div className="h-2" style={{ backgroundColor: tier.color }} />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="text-sm font-bold text-gray-800 leading-tight">{c.name}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-xs text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded-full">{c.district}</span>
                      </div>
                    </div>
                    {/* 价格标签 */}
                    <span className={`shrink-0 text-xs font-bold px-2 py-1 rounded-lg ${tier.bg}`}>
                      {c.pricePerSqm >= 10000 ? (c.pricePerSqm / 10000).toFixed(1) + '万' : c.pricePerSqm + '元'}
                    </span>
                  </div>
                  {/* 价格信息 */}
                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-400">单价</span>
                      <span className="text-sm font-bold" style={{ color: tier.color }}>
                        {c.pricePerSqm.toLocaleString()}元/㎡
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-400">套均</span>
                      <span className="text-sm font-semibold text-gray-700">{c.avgTotalPrice}万/套</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-400">月租</span>
                      <span className="text-xs text-gray-600">{c.rentalAvg}元/月</span>
                    </div>
                  </div>
                  {/* 标签 */}
                  <div className="flex flex-wrap gap-1 mt-3">
                    {c.tags.slice(0, 2).map(tag => (
                      <span key={tag} className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 text-center">
          <button
            onClick={() => navigate('/pricemap')}
            className="inline-flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            查看全部 {priceCommunities.length} 个小区均价 →
          </button>
        </div>
      </section>

      {/* 经纪人 */}
      <section className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-gray-800">吉林市明星经纪人</h2>
            <p className="text-sm text-gray-400 mt-0.5">认证经纪 · 各区专业服务</p>
          </div>
          <button
            onClick={() => navigate('/agents')}
            className="flex items-center gap-1 text-primary-600 text-sm hover:text-primary-700"
          >
            全部经纪人 <ArrowRight size={16} />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.slice(0, 6).map((a) => (
            <AgentCard key={a.id} agent={a} />
          ))}
        </div>
      </section>

      {/* 吉林市区域导航 - 移到这里 */}
      <section className="max-w-7xl mx-auto px-4 pb-6 mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-800">按区域找房</h2>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {mainDistricts.map((d) => {
            const count = properties.filter(p => p.district === d.value).length;
            return (
              <button
                key={d.value}
                onClick={() => navigate(`/list?type=二手房&district=${d.value}`)}
                className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm border border-gray-100 hover:border-primary-300 hover:shadow-md transition-all group"
              >
                <div className="w-12 h-12 bg-primary-50 rounded-full flex items-center justify-center mb-2 group-hover:bg-primary-100 transition-colors">
                  <Home size={22} className="text-primary-600" />
                </div>
                <div className="font-semibold text-gray-800 text-sm">{d.value}</div>
                <div className="text-xs text-gray-400 mt-0.5">{d.desc}</div>
                <div className="text-xs text-primary-600 font-medium mt-1">{count} 套在售</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 品牌保障 - 移到底部 */}
      <section className="bg-primary-600 mt-8">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <h2 className="text-2xl font-bold text-white text-center mb-8">安鑫看房吉林服务保障</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: ShieldCheck, title: '真实房源认证', desc: '吉林市全区域房源均经过严格核验，拒绝虚假房源，保障买卖安全' },
              { icon: Headphones, title: '7×24 本地服务', desc: '吉林市本地经纪团队，全天候在线解答，带您看房随时约' },
              { icon: Award, title: '专业评估报告', desc: '提供吉林市各区精准房价评估，助您做出明智置业决策' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-4 p-5 bg-white/10 rounded-xl backdrop-blur-sm">
                <div className="shrink-0 w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                  <item.icon size={24} className="text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">{item.title}</h3>
                  <p className="text-primary-100 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-10">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-7 h-7 rounded-md bg-primary-600 flex items-center justify-center">
              <Home size={14} className="text-white" />
            </div>
            <span className="text-lg font-bold text-white">安鑫看房吉林</span>
            <span className="text-gray-500 text-sm ml-2">—— 吉林市专业房产平台</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
            {[
              { title: '找房', links: ['船营区二手房', '昌邑区新房', '龙潭区租房', '丰满区豪宅'] },
              { title: '热门区域', links: ['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区'] },
              { title: '关于我们', links: ['平台介绍', '加入我们', '媒体报道', '合作伙伴'] },
              { title: '帮助中心', links: ['买房指南', '租房攻略', '贷款计算', '联系我们'] },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="text-white font-medium mb-3">{col.title}</h4>
                <ul className="space-y-2">
                  {col.links.map((l) => (
                    <li key={l}>
                      <a href="#" className="text-sm hover:text-white transition-colors">{l}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row justify-between gap-2 text-xs">
            <span>© 2026 安鑫看房吉林 版权所有 | 吉林市专业房产信息服务平台</span>
            <span>吉ICP备xxxxxxxx号 | 吉公网安备xxxxxxxxxx号</span>
          </div>
        </div>
      </footer>

      {/* 房主租售登记弹窗 */}
      {showOwnerRegister && (
        <OwnerSaleRegister onClose={() => setShowOwnerRegister(false)} />
      )}

      {/* 租房买房登记弹窗 */}
      {showBuyerRegister && (
        <BuyerRegister onClose={() => setShowBuyerRegister(false)} />
      )}
    </div>
  );
}

// 房主租售登记表组件
function OwnerSaleRegister({ onClose }: { onClose: () => void }) {
  const OWNERS_KEY = 'daikan_admin_owners';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [wechat, setWechat] = useState('');
  const [propertyType, setPropertyType] = useState<'出售' | '出租'>('出售');
  const [community, setCommunity] = useState('');
  const [rooms, setRooms] = useState('');
  const [area, setArea] = useState('');
  const [price, setPrice] = useState('');
  const [district, setDistrict] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // 从云端加载已有数据
  useEffect(() => {
    const loadOwners = async () => {
      try {
        const cloudOwners = await fetchCloudOwners();
        if (cloudOwners && cloudOwners.length > 0) {
          localStorage.setItem(OWNERS_KEY, JSON.stringify(cloudOwners));
        }
      } catch { /* ignore */ }
    };
    loadOwners();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      alert('请填写姓名和联系电话');
      return;
    }
    if (!community.trim()) {
      alert('请填写房屋信息');
      return;
    }

    setSubmitting(true);
    
    // 创建房主登记记录
    const owner = {
      id: Date.now(),
      name: name.trim(),
      phone: phone.trim(),
      wechat: wechat.trim(),
      propertyType,
      propertyInfo: `${community}${rooms ? ' ' + rooms : ''}${area ? ' ' + area + '㎡' : ''}`,
      district: district.trim(),
      price: price.trim(),
      notes: notes.trim(),
      createdAt: new Date().toISOString().slice(0, 10)
    };

    // 保存到 localStorage（后台可以读取）
    try {
      const stored = localStorage.getItem(OWNERS_KEY);
      const owners = stored ? JSON.parse(stored) : [];
      owners.unshift(owner);
      localStorage.setItem(OWNERS_KEY, JSON.stringify(owners));
      // 同步到云端
      uploadCloudOwners(owners);
      setSuccess(true);
    } catch {
      alert('提交失败，请重试');
    }
    
    setSubmitting(false);
  };

  if (success) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✅</span>
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">提交成功！</h3>
          <p className="text-gray-500 mb-6">您的房源信息已提交，<br/>工作人员会尽快联系您</p>
          <button 
            onClick={onClose}
            className="w-full bg-primary-600 text-white py-3 rounded-xl font-medium hover:bg-primary-700 transition-colors"
          >
            知道了
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white px-6 py-4 border-b flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
              <span className="text-xl">🏠</span>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">房主租售登记</h3>
              <p className="text-xs text-gray-400">填写房源信息，我们帮您快速出售/出租</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* 性质选择 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">租售性质 <span className="text-red-500">*</span></label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setPropertyType('出售')}
                className={`flex-1 py-3 rounded-xl font-medium transition-all ${
                  propertyType === '出售' 
                    ? 'bg-red-500 text-white shadow-md' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                🏠 出售
              </button>
              <button
                type="button"
                onClick={() => setPropertyType('出租')}
                className={`flex-1 py-3 rounded-xl font-medium transition-all ${
                  propertyType === '出租' 
                    ? 'bg-blue-500 text-white shadow-md' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                🔑 出租
              </button>
            </div>
          </div>

          {/* 姓名 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">您的姓名 <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="请输入您的姓名"
            />
          </div>

          {/* 联系方式 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">联系电话 <span className="text-red-500">*</span></label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="手机号码"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">微信号</label>
              <input
                type="text"
                value={wechat}
                onChange={e => setWechat(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="选填"
              />
            </div>
          </div>

          {/* 小区名称 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">小区名称 <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={community}
              onChange={e => setCommunity(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="如：江湾城、财富广场等"
            />
          </div>

          {/* 户型和面积 */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">户型</label>
              <select
                value={rooms}
                onChange={e => setRooms(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="">选择</option>
                <option>1室</option>
                <option>2室</option>
                <option>3室</option>
                <option>4室</option>
                <option>5室及以上</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">面积(㎡)</label>
              <input
                type="number"
                value={area}
                onChange={e => setArea(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="建筑面积"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">意向{propertyType === '出售' ? '总价(万)' : '租金(元/月)'}</label>
              <input
                type="number"
                value={price}
                onChange={e => setPrice(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="价格"
              />
            </div>
          </div>

          {/* 区域 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">所在区域</label>
            <select
              value={district}
              onChange={e => setDistrict(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            >
              <option value="">请选择区域</option>
              {['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市', '蛟河市'].map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* 备注 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">补充说明</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
              placeholder="如：装修情况、楼层、特殊要求等（选填）"
            />
          </div>

          {/* 提交按钮 */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-xl font-medium hover:from-red-600 hover:to-red-700 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? '提交中...' : '提交登记'}
            </button>
            <p className="text-xs text-gray-400 text-center mt-3">
              提交后工作人员会尽快电话联系您，请保持电话畅通
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}

// 租房买房登记表组件
function BuyerRegister({ onClose }: { onClose: () => void }) {
  const BUYERS_KEY = 'daikan_admin_buyers';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [wechat, setWechat] = useState('');
  const [wantType, setWantType] = useState<'买房' | '租房'>('买房');
  const [district, setDistrict] = useState('');
  const [community, setCommunity] = useState('');
  const [rooms, setRooms] = useState('');
  const [area, setArea] = useState('');
  const [budget, setBudget] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // 从云端加载已有数据
  useEffect(() => {
    const loadBuyers = async () => {
      try {
        const cloudBuyers = await fetchCloudBuyers();
        if (cloudBuyers && cloudBuyers.length > 0) {
          localStorage.setItem(BUYERS_KEY, JSON.stringify(cloudBuyers));
        }
      } catch { /* ignore */ }
    };
    loadBuyers();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      alert('请填写姓名和联系电话');
      return;
    }

    setSubmitting(true);

    const buyer = {
      id: Date.now(),
      name: name.trim(),
      phone: phone.trim(),
      wechat: wechat.trim(),
      wantType,
      district: district.trim(),
      community: community.trim(),
      rooms: rooms.trim(),
      area: area.trim(),
      budget: budget.trim(),
      notes: notes.trim(),
      createdAt: new Date().toISOString().slice(0, 10)
    };

    try {
      const stored = localStorage.getItem(BUYERS_KEY);
      const buyers = stored ? JSON.parse(stored) : [];
      buyers.unshift(buyer);
      localStorage.setItem(BUYERS_KEY, JSON.stringify(buyers));
      // 同步到云端
      uploadCloudBuyers(buyers);
      setSuccess(true);
    } catch {
      alert('提交失败，请重试');
    }

    setSubmitting(false);
  };

  if (success) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✅</span>
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">提交成功！</h3>
          <p className="text-gray-500 mb-2">您的需求已提交，审核通过后将在首页展示</p>
          <p className="text-sm text-purple-600 font-medium mb-6">预计1个工作日内可见，请保持电话畅通</p>
          <button
            onClick={onClose}
            className="w-full bg-primary-600 text-white py-3 rounded-xl font-medium hover:bg-primary-700 transition-colors"
          >
            知道了
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white px-6 py-4 border-b flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
              <span className="text-xl">📝</span>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">租房买房登记</h3>
              <p className="text-xs text-gray-400">告诉我们您的需求，我们帮您找房</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* 需求类型 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">需求类型 <span className="text-red-500">*</span></label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setWantType('买房')}
                className={`flex-1 py-3 rounded-xl font-medium transition-all ${
                  wantType === '买房'
                    ? 'bg-purple-500 text-white shadow-md'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                🏠 买房
              </button>
              <button
                type="button"
                onClick={() => setWantType('租房')}
                className={`flex-1 py-3 rounded-xl font-medium transition-all ${
                  wantType === '租房'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                🔑 租房
              </button>
            </div>
          </div>

          {/* 姓名 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">您的姓名 <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="请输入您的姓名"
            />
          </div>

          {/* 联系方式 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">联系电话 <span className="text-red-500">*</span></label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="手机号码"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">微信号</label>
              <input
                type="text"
                value={wechat}
                onChange={e => setWechat(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="选填"
              />
            </div>
          </div>

          {/* 期望区域 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">期望区域</label>
            <select
              value={district}
              onChange={e => setDistrict(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="">请选择区域</option>
              {['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市', '蛟河市'].map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* 小区名称 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">期望小区</label>
            <input
              type="text"
              value={community}
              onChange={e => setCommunity(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="如有特定小区需求请填写"
            />
          </div>

          {/* 户型和面积 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">期望户型</label>
              <select
                value={rooms}
                onChange={e => setRooms(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="">选择</option>
                <option>1室</option>
                <option>2室</option>
                <option>3室</option>
                <option>4室</option>
                <option>5室及以上</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">期望面积(㎡)</label>
              <input
                type="number"
                value={area}
                onChange={e => setArea(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="建筑面积"
              />
            </div>
          </div>

          {/* 预算 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">预算范围</label>
            <input
              type="text"
              value={budget}
              onChange={e => setBudget(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder={wantType === '买房' ? '如：50-80万' : '如：1000-2000元/月'}
            />
          </div>

          {/* 备注 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">补充说明</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              placeholder="如：装修要求、楼层要求、入住时间等（选填）"
            />
          </div>

          {/* 提交按钮 */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-purple-500 to-purple-600 text-white py-3 rounded-xl font-medium hover:from-purple-600 hover:to-purple-700 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? '提交中...' : '提交登记'}
            </button>
            <p className="text-xs text-gray-400 text-center mt-3">
              提交后需平台审核通过后展示，预计1个工作日内可见
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
