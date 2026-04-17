import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, ChevronDown, Shield, TrendingUp, Headphones } from 'lucide-react';

const districts = ['吉林市', '船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市'];

const hotDistricts = ['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区'];

const priceRanges = [
  { label: '50万以下', min: 0, max: 50 },
  { label: '50-80万', min: 50, max: 80 },
  { label: '80-100万', min: 80, max: 100 },
  { label: '100-150万', min: 100, max: 150 },
  { label: '150万以上', min: 150, max: 9999 },
];

const roomCounts = [
  { label: '1室', value: 1 },
  { label: '2室', value: 2 },
  { label: '3室', value: 3 },
  { label: '4室+', value: 4 },
];

const propertyTypes = [
  { label: '新楼盘', value: '新楼盘' },
  { label: '二手房', value: '二手房' },
  { label: '商铺', value: '商铺' },
  { label: '租房', value: '租房' },
];

const districtEmoji: Record<string, string> = {
  船营区: '🏙', 昌邑区: '🌆', 龙潭区: '🏭',
  丰满区: '⛰', 高新区: '🏢', 经开区: '🌉',
};

export default function HeroSearch() {
  const navigate = useNavigate();
  const [activeType, setActiveType] = useState('新楼盘');
  const [searchVal, setSearchVal] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('吉林市');
  const [districtOpen, setDistrictOpen] = useState(false);
  const [selectedPrice, setSelectedPrice] = useState<number | null>(null);
  const [selectedRooms, setSelectedRooms] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭下拉
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDistrictOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = () => {
    const query: Record<string, string> = { type: activeType };
    if (selectedDistrict !== '吉林市') query.district = selectedDistrict;
    if (searchVal.trim()) query.q = searchVal.trim();
    if (selectedPrice !== null) {
      const range = priceRanges[selectedPrice];
      query.minPrice = String(range.min);
      query.maxPrice = String(range.max === 9999 ? '' : range.max);
    }
    if (selectedRooms !== null) query.rooms = String(selectedRooms + (selectedRooms === 4 ? '以上' : '室'));
    navigate(`/list?${new URLSearchParams(query).toString()}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <section className="relative min-h-[520px] flex items-center justify-center overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img
          src="https://picsum.photos/seed/jilin-city/1600/900"
          alt="吉林市城市背景"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-primary-900/75 via-primary-800/65 to-primary-700/55" />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-4xl mx-auto px-4 text-center">
        {/* 标题 */}
        <h1 className="text-3xl md:text-4xl font-black text-white mb-3 tracking-tight">
          吉林买房租房，先看 <span className="text-yellow-300">daikan58</span>
        </h1>
        <p className="text-primary-100 text-sm mb-6">
          覆盖船营·昌邑·龙潭·丰满·高新·经开全区域 · 真实房源 · 专业服务
        </p>

        {/* Type Tabs */}
        <div className="flex justify-center mb-0 rounded-t-2xl overflow-hidden">
          {propertyTypes.map((t, i) => (
            <button
              key={t.value}
              onClick={() => { setActiveType(t.value); setSelectedPrice(null); setSelectedRooms(null); }}
              className={`flex-1 py-3 text-sm font-semibold transition-all ${
                activeType === t.value
                  ? 'bg-white text-primary-700 shadow-sm'
                  : 'bg-white/15 text-white/80 hover:bg-white/25'
              } ${i === 0 ? 'rounded-tl-2xl' : ''} ${i === propertyTypes.length - 1 ? 'rounded-tr-2xl' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search Box */}
        <div className="bg-white/95 backdrop-blur-sm rounded-b-2xl rounded-tr-2xl shadow-2xl p-4 ring-1 ring-white/50">
          <div className="flex items-center gap-2">
            {/* 区域下拉 */}
            <div className="relative shrink-0" ref={dropdownRef}>
              <button
                onClick={() => setDistrictOpen(v => !v)}
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:border-primary-400 hover:text-primary-600 transition-all"
              >
                <MapPin size={15} className="text-primary-500" />
                <span>{selectedDistrict}</span>
                <ChevronDown size={14} className={`text-gray-400 transition-transform ${districtOpen ? 'rotate-180' : ''}`} />
              </button>
              {districtOpen && (
                <div className="absolute top-full left-0 mt-1 w-36 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-50 text-left">
                  {districts.map((d) => (
                    <button
                      key={d}
                      onClick={() => { setSelectedDistrict(d); setDistrictOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-primary-50 transition-colors ${selectedDistrict === d ? 'text-primary-600 font-semibold bg-primary-50' : 'text-gray-700'}`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 关键词输入 */}
            <input
              type="text"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`搜索${activeType}小区、楼盘、街道...`}
              className="flex-1 text-base outline-none py-2.5 text-gray-700 placeholder-gray-400 bg-transparent"
            />

            {/* 搜索按钮 */}
            <button
              onClick={handleSearch}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-5 py-2.5 rounded-xl font-semibold transition-all hover:shadow-lg active:scale-95 shrink-0"
            >
              <Search size={17} />
              搜索
            </button>
          </div>

          {/* 价格快捷筛选 */}
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-gray-100">
            <span className="text-xs text-gray-400 shrink-0 mr-1">价格：</span>
            {priceRanges.map((p, i) => (
              <button
                key={p.label}
                onClick={() => setSelectedPrice(selectedPrice === i ? null : i)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                  selectedPrice === i
                    ? 'bg-primary-600 text-white border-primary-600 font-medium'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300 hover:text-primary-600'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* 户型快捷筛选 */}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className="text-xs text-gray-400 shrink-0 mr-1">户型：</span>
            {roomCounts.map((r, i) => (
              <button
                key={r.label}
                onClick={() => setSelectedRooms(selectedRooms === i ? null : i)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                  selectedRooms === i
                    ? 'bg-primary-600 text-white border-primary-600 font-medium'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300 hover:text-primary-600'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* 热门区域网格 */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mt-6">
          {hotDistricts.map((d) => (
            <button
              key={d}
              onClick={() => navigate(`/list?type=${activeType}&district=${d}`)}
              className="flex flex-col items-center gap-1.5 py-3 px-2 bg-white/15 hover:bg-white/25 rounded-2xl border border-white/20 hover:border-white/40 transition-all group"
            >
              <span className="text-2xl">{districtEmoji[d] || '📍'}</span>
              <span className="text-white text-xs font-medium group-hover:text-yellow-200 transition-colors">{d}</span>
            </button>
          ))}
        </div>

        {/* 保障标签 */}
        <div className="flex justify-center gap-6 mt-5">
          {[
            { icon: Shield, text: '真实房源核验' },
            { icon: TrendingUp, text: '行情透明可查' },
            { icon: Headphones, text: '7×24专属服务' },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-1.5 text-primary-100 text-xs">
              <Icon size={13} className="text-yellow-300" />
              <span>{text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
