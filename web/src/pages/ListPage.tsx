import { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { SlidersHorizontal, LayoutGrid, List, ChevronDown, X, MapPin } from 'lucide-react';
import PropertyCard from '../components/PropertyCard';
import { JL_DISTRICTS, Property } from '../data/mockData';
import { usePropertySync } from '../hooks/usePropertySync';

const ROOMS = ['全部', '1室', '2室', '3室', '4室+'];
const BUILDING_TYPES = ['全部', '电梯房', '步梯房'];

// 吉林市二手房价格区间（单价约5000-9000元/㎡，总价相对较低）
const PRICE_RANGES_SALE = [
  { label: '全部', min: 0, max: Infinity },
  { label: '30万以下', min: 0, max: 30 },
  { label: '50万以下', min: 0, max: 50 },
  { label: '50-80万', min: 50, max: 80 },
  { label: '80-100万', min: 80, max: 100 },
  { label: '100-150万', min: 100, max: 150 },
  { label: '150万以上', min: 150, max: Infinity },
];

// 吉林市租房价格区间
const PRICE_RANGES_RENT = [
  { label: '全部', min: 0, max: Infinity },
  { label: '800以下', min: 0, max: 800 },
  { label: '800-1500', min: 800, max: 1500 },
  { label: '1500-2000', min: 1500, max: 2000 },
  { label: '2000-3000', min: 2000, max: 3000 },
  { label: '3000以上', min: 3000, max: Infinity },
];

const SORT_OPTIONS = [
  { label: '最新发布', value: 'default' },
  { label: '单价从低到高', value: 'price_asc' },
  { label: '单价从高到低', value: 'price_desc' },
  { label: '面积从小到大', value: 'area_asc' },
  { label: '面积从大到小', value: 'area_desc' },
];

export default function ListPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const typeParam = searchParams.get('type') || '二手房';
  const qParam = searchParams.get('q') || '';
  const districtParam = searchParams.get('district') || '';

  // 使用同步钩子，自动监听数据变化
  const { properties, loading } = usePropertySync();

  const [selectedType, setSelectedType] = useState(typeParam);
  const [selectedDistrict, setSelectedDistrict] = useState(districtParam || '全部');
  const [selectedRooms, setSelectedRooms] = useState('全部');
  const [selectedBuildingType, setSelectedBuildingType] = useState('全部');
  const [selectedPriceIdx, setSelectedPriceIdx] = useState(0);
  const [sortBy, setSortBy] = useState('default');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  // 切换类型时重置排序为默认
  const prevType = { current: selectedType };
  useEffect(() => {
    if (prevType.current !== selectedType) {
      setSortBy('default');
      prevType.current = selectedType;
    }
  }, [selectedType]);

  const isRent = selectedType === '租房' || selectedType === '租商铺';
  const priceRanges = isRent ? PRICE_RANGES_RENT : PRICE_RANGES_SALE;

  const filtered = useMemo(() => {
    let result = properties.filter((p) => {
      if (p.type !== selectedType) return false;
      if (selectedDistrict !== '全部' && p.district !== selectedDistrict) return false;
      if (qParam && !p.title.includes(qParam) && !p.community.includes(qParam) && !p.district.includes(qParam)) return false;
      if (selectedBuildingType !== '全部' && p.buildingType !== selectedBuildingType) return false;

      const range = priceRanges[selectedPriceIdx];
      if (p.price < range.min || p.price > range.max) return false;

      if (selectedRooms !== '全部') {
        if (selectedRooms === '4室+') {
          if (!p.rooms.startsWith('4') && !p.rooms.startsWith('5')) return false;
        } else {
          if (!p.rooms.startsWith(selectedRooms[0])) return false;
        }
      }
      return true;
    });

    // 置顶优先的排序辅助函数
    const pinnedFirst = (a: typeof result[0], b: typeof result[0]) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return 0;
    };

    switch (sortBy) {
      case 'default':
        result.sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          const pinned = pinnedFirst(a, b);
          if (pinned !== 0) return pinned;
          return dateB - dateA; // 最新添加的排在前面
        });
        break;
      case 'price_asc': result.sort((a, b) => { const p = pinnedFirst(a, b); return p !== 0 ? p : a.unitPrice - b.unitPrice; }); break;
      case 'price_desc': result.sort((a, b) => { const p = pinnedFirst(a, b); return p !== 0 ? p : b.unitPrice - a.unitPrice; }); break;
      case 'area_asc': result.sort((a, b) => { const p = pinnedFirst(a, b); return p !== 0 ? p : a.area - b.area; }); break;
      case 'area_desc': result.sort((a, b) => { const p = pinnedFirst(a, b); return p !== 0 ? p : b.area - a.area; }); break;
    }
    return result;
  }, [selectedType, selectedDistrict, selectedRooms, selectedBuildingType, selectedPriceIdx, sortBy, qParam, priceRanges]);

  const activeFilters = [
    selectedRooms !== '全部' ? selectedRooms : null,
    selectedBuildingType !== '全部' ? selectedBuildingType : null,
    selectedPriceIdx !== 0 ? priceRanges[selectedPriceIdx].label : null,
    selectedDistrict !== '全部' ? selectedDistrict : null,
    qParam ? `"${qParam}"` : null,
  ].filter(Boolean) as string[];

  const handleTypeChange = (t: string) => {
    setSelectedType(t);
    setSelectedPriceIdx(0);
    navigate(`/list?type=${t}${selectedDistrict !== '全部' ? `&district=${selectedDistrict}` : ''}`);
  };

  const handleDistrictChange = (d: string) => {
    setSelectedDistrict(d);
    navigate(`/list?type=${selectedType}${d !== '全部' ? `&district=${d}` : ''}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-5">
      {/* Type Tabs */}
      <div className="flex gap-1 mb-4">
        {['新楼盘', '二手房', '商铺', '租商铺', '租房'].map((t) => (
          <button
            key={t}
            onClick={() => handleTypeChange(t)}
            className={`px-5 py-2 rounded-lg font-medium text-sm transition-all ${
              selectedType === t
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* 区域筛选 - 吉林市各区 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-3">
        <div className="flex items-center gap-2 mb-2">
          <MapPin size={15} className="text-primary-600" />
          <span className="text-sm font-medium text-gray-700">选择区域</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {JL_DISTRICTS.map((d) => (
            <button
              key={d.value}
              onClick={() => handleDistrictChange(d.value)}
              className={`flex items-center gap-1 text-xs px-3 py-2 rounded-lg border transition-all ${
                selectedDistrict === d.value
                  ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                  : 'border-gray-200 text-gray-600 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50'
              }`}
            >
              <span className="font-medium">{d.label}</span>
              {d.desc && d.value !== '全部' && (
                <span className={`text-xs ${selectedDistrict === d.value ? 'text-primary-200' : 'text-gray-400'}`}>
                  {d.desc}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 筛选条件 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <SlidersHorizontal size={16} className="text-primary-600" />
          <span className="text-sm font-medium text-gray-700">筛选条件</span>
        </div>

        {/* Rooms */}
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <span className="text-xs text-gray-400 w-12 shrink-0">户型</span>
          {ROOMS.map((r) => (
            <button
              key={r}
              onClick={() => setSelectedRooms(r)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                selectedRooms === r
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'border-gray-200 text-gray-600 hover:border-primary-300'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Building Type */}
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <span className="text-xs text-gray-400 w-12 shrink-0">楼型</span>
          {BUILDING_TYPES.map((bt) => (
            <button
              key={bt}
              onClick={() => setSelectedBuildingType(bt)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all flex items-center gap-1 ${
                selectedBuildingType === bt
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'border-gray-200 text-gray-600 hover:border-primary-300'
              }`}
            >
              {bt === '电梯房' && (
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <path d="M9 8l3-3 3 3M9 16l3 3 3-3"/>
                </svg>
              )}
              {bt === '步梯房' && (
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3,20 8,20 8,14 13,14 13,8 18,8 18,4"/>
                </svg>
              )}
              {bt}
            </button>
          ))}
        </div>

        {/* Price */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-gray-400 w-12 shrink-0">价格</span>
          {priceRanges.map((r, i) => (
            <button
              key={r.label}
              onClick={() => setSelectedPriceIdx(i)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                selectedPriceIdx === i
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'border-gray-200 text-gray-600 hover:border-primary-300'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm text-gray-500">
            {loading ? '加载中...' : (
              <>
                共找到{selectedDistrict !== '全部' ? ` ${selectedDistrict}` : '吉林市'}
                <strong className="text-gray-800 text-base">{filtered.length}</strong>
                套{selectedType}
              </>
            )}
          </span>
          {activeFilters.map((f) => (
            <span key={f} className="flex items-center gap-1 text-xs bg-primary-50 text-primary-700 px-2.5 py-1 rounded-full border border-primary-200">
              {f}
              <X size={11} className="cursor-pointer hover:text-red-500" onClick={() => {
                if (f === selectedDistrict) handleDistrictChange('全部');
                if (f === selectedRooms) setSelectedRooms('全部');
              }} />
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* Sort Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowSortDropdown(!showSortDropdown)}
              className="flex items-center gap-1.5 text-sm text-gray-600 border border-gray-200 rounded-lg px-3 py-1.5 hover:border-primary-300"
            >
              {SORT_OPTIONS.find(o => o.value === sortBy)?.label}
              <ChevronDown size={14} />
            </button>
            {showSortDropdown && (
              <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg shadow-lg border border-gray-100 z-20">
                {SORT_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    onClick={() => { setSortBy(o.value); setShowSortDropdown(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 ${
                      sortBy === o.value ? 'text-primary-600 font-medium' : 'text-gray-700'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* View Mode */}
          <div className="flex border border-gray-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 ${viewMode === 'grid' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:bg-gray-50'}`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 ${viewMode === 'list' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:bg-gray-50'}`}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Property Grid/List */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-5xl mb-4">🏠</div>
          <p className="text-lg font-medium">暂无符合条件的房源</p>
          <p className="text-sm mt-2">试试调整区域或筛选条件</p>
          <button
            onClick={() => { setSelectedDistrict('全部'); setSelectedRooms('全部'); setSelectedPriceIdx(0); }}
            className="mt-4 px-5 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700"
          >
            清除筛选条件
          </button>
        </div>
      ) : (
        <div className={viewMode === 'grid'
          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
          : 'flex flex-col gap-3'
        }>
          {filtered.map((p) => (
            viewMode === 'grid'
              ? <PropertyCard key={p.id} property={p} />
              : <ListItemCard key={p.id} property={p} />
          ))}
        </div>
      )}
    </div>
  );
}

// List View Card
function ListItemCard({ property }: { property: Property }) {
  const navigate = useNavigate();
  const isRent = property.type === '租房' || property.type === '租商铺';
  // 单位Price：>=100 视为元/㎡需转换，<100 视为万/㎡直接显示
  const displayUnitPrice = isRent
    ? String(property.price)
    : (property.unitPrice >= 100 ? (property.unitPrice / 10000).toFixed(2) : property.unitPrice.toFixed(2));

  return (
    <div
      className="card flex cursor-pointer"
      onClick={() => navigate(`/property/${property.id}`)}
    >
      <img
        src={property.images[0]}
        alt={property.title}
        className="w-48 h-32 object-cover shrink-0"
      />
      <div className="p-4 flex-1">
        <h3 className="font-medium text-gray-800 mb-2 hover:text-primary-600">{property.title}</h3>
        <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
          <span>{property.rooms}</span>
          <span>|</span>
          <span>{property.area}㎡</span>
          <span>|</span>
          <span>{property.community}</span>
          <span className="flex items-center gap-0.5 text-primary-600">
            <MapPin size={11} />{property.district}
          </span>
        </div>
        <div className="flex flex-wrap gap-1">
          {property.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">{tag}</span>
          ))}
        </div>
      </div>
      <div className="p-4 shrink-0 flex flex-col justify-center min-w-[120px]">
        {/* 主显示：参考单价（大） */}
        <div className="text-2xl font-bold price-red leading-tight">
          {displayUnitPrice}
          <span className="text-sm font-normal ml-0.5">
            {isRent ? '元/月' : '万/㎡'}
          </span>
        </div>
        {/* 次显示：总价（小，靠右） */}
        {!isRent && (
          <div className="text-xs text-gray-400 mt-1 text-right">
            总价 {property.price}{property.priceUnit}
          </div>
        )}
      </div>
    </div>
  );
}
