import { useEffect, useRef, useState } from 'react';
import { communities, PRICE_TIERS, DISTRICT_CENTERS } from '../data/jilinCommunityPrices';
import type { CommunityPrice } from '../data/jilinCommunityPrices';
import { TrendingUp, Filter, X, BarChart3 } from 'lucide-react';

// 高德地图 Key & 安全密钥
const AMAP_KEY = 'f22f6331d260f8da004dad57db141d0f';
const AMAP_SECURITY_CODE = '9ba4d10e1159f3ecd1773bf877cdc104';

// 吉林市地图中心（高德坐标）
const JILIN_CENTER: [number, number] = [126.565, 43.855];

function getPriceTier(price: number) {
  return PRICE_TIERS.find(t => price >= t.min && price < t.max) || PRICE_TIERS[PRICE_TIERS.length - 1];
}

export default function PriceMapPage() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const infoWindowRef = useRef<any>(null);

  const [selectedDistrict, setSelectedDistrict] = useState<string>('全部');
  const [selectedTier, setSelectedTier] = useState<string>('全部');
  const [selectedCommunity, setSelectedCommunity] = useState<CommunityPrice | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const districts = ['全部', ...Array.from(new Set(communities.map(c => c.district)))];

  const filtered = communities.filter(c => {
    const dMatch = selectedDistrict === '全部' || c.district === selectedDistrict;
    const tier = getPriceTier(c.pricePerSqm);
    const tMatch = selectedTier === '全部' || tier.label === selectedTier;
    return dMatch && tMatch;
  });

  const avgPrice = filtered.length
    ? Math.round(filtered.reduce((s, c) => s + c.pricePerSqm, 0) / filtered.length)
    : 0;
  const minPrice = filtered.length ? Math.min(...filtered.map(c => c.pricePerSqm)) : 0;
  const maxPrice = filtered.length ? Math.max(...filtered.map(c => c.pricePerSqm)) : 0;

  // 加载高德地图
  useEffect(() => {
    if ((window as any).AMap) {
      setMapReady(true);
      return;
    }
    (window as any)._AMapSecurityConfig = {
      securityJsCode: AMAP_SECURITY_CODE,
    };
    const script = document.createElement('script');
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${AMAP_KEY}&plugin=AMap.Scale,AMap.ToolBar`;
    script.async = true;
    script.onload = () => setMapReady(true);
    document.head.appendChild(script);
    return () => {
      // cleanup
    };
  }, []);

  // 初始化地图
  useEffect(() => {
    if (!mapReady || !mapContainer.current || mapInstance.current) return;
    const AMap = (window as any).AMap;
    if (!AMap) return;

    mapInstance.current = new AMap.Map(mapContainer.current, {
      zoom: 12,
      center: JILIN_CENTER,
      mapStyle: 'amap://styles/whitesmoke',
    });

    // 信息窗体
    infoWindowRef.current = new AMap.InfoWindow({
      autoMove: true,
      closeWhenClickMap: true,
      isCustom: false,
    });

    setMapReady(true);
  }, [mapReady]);

  // 渲染标注点
  useEffect(() => {
    if (!mapInstance.current || !mapReady) return;
    const AMap = (window as any).AMap;
    if (!AMap) return;

    // 清除旧标注
    markersRef.current.forEach(m => m.setMap(null));
    markersRef.current = [];

    filtered.forEach((c, idx) => {
      const tier = getPriceTier(c.pricePerSqm);
      const baseSize = Math.max(8, Math.min(20, (c.pricePerSqm - 3000) / 350));

      // 创建圆点标注
      const dot = document.createElement('div');
      dot.style.cssText = `
        width: ${baseSize * 2}px;
        height: ${baseSize * 2}px;
        border-radius: 50%;
        background: ${tier.color};
        opacity: 0.85;
        border: 2px solid white;
        box-shadow: 0 1px 4px rgba(0,0,0,0.25);
        cursor: pointer;
        transition: all 0.15s;
      `;

      dot.addEventListener('mouseenter', () => {
        dot.style.transform = 'scale(1.4)';
        dot.style.boxShadow = `0 0 0 3px ${tier.color}55, 0 2px 8px rgba(0,0,0,0.35)`;
        dot.style.zIndex = '10';
        setHoveredIdx(idx);
      });
      dot.addEventListener('mouseleave', () => {
        dot.style.transform = 'scale(1)';
        dot.style.boxShadow = '0 1px 4px rgba(0,0,0,0.25)';
        dot.style.zIndex = '1';
        setHoveredIdx(null);
      });

      const marker = new AMap.Marker({
        position: new AMap.LngLat(c.lng, c.lat),
        content: dot,
        offset: new AMap.Pixel(-baseSize, -baseSize),
        extData: c,
      });

      marker.on('click', () => {
        setSelectedCommunity(c);
        const tier2 = getPriceTier(c.pricePerSqm);
        const rentRatio = Math.round((c.rentalAvg * 12 / (c.avgTotalPrice * 10000)) * 100);
        const info = `
          <div style="padding:4px 6px;min-width:220px;max-width:280px;font-family:system-ui,sans-serif">
            <div style="font-weight:700;font-size:15px;color:#111;margin-bottom:2px">${c.name}</div>
            <div style="font-size:11px;color:#888;margin-bottom:8px">${c.district} · ${c.buildYear}年建成</div>
            <table style="width:100%;border-collapse:collapse;font-size:13px">
              <tr><td style="color:#666;padding:2px 0">参考均价</td><td style="text-align:right;font-weight:700;color:#dc2626;font-size:16px">${c.pricePerSqm.toLocaleString()} <span style="font-size:11px;font-weight:400">元/㎡</span></td></tr>
              <tr><td style="color:#666;padding:2px 0">套均总价</td><td style="text-align:right;font-weight:600;color:#333">${c.avgTotalPrice}万</td></tr>
              <tr><td style="color:#666;padding:2px 0">月租参考</td><td style="text-align:right;font-weight:600;color:#333">${c.rentalAvg}元/月</td></tr>
              <tr><td style="color:#666;padding:2px 0">租售比</td><td style="text-align:right;font-weight:600;color:#333">${rentRatio}%</td></tr>
            </table>
            <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">
              ${c.tags.map((t: string) => `<span style="font-size:11px;background:#eff6ff;color:#2563eb;padding:1px 8px;border-radius:99px">${t}</span>`).join('')}
            </div>
            <div style="margin-top:8px;padding-top:8px;border-top:1px solid #eee;text-align:center">
              <a href="/list?q=${encodeURIComponent(c.name)}" style="font-size:12px;color:#2563eb;text-decoration:none;font-weight:500">查看该小区房源 →</a>
            </div>
          </div>
        `;
        infoWindowRef.current?.setContent(info);
        infoWindowRef.current?.open(mapInstance.current, new AMap.LngLat(c.lng, c.lat));
      });

      marker.setMap(mapInstance.current);
      markersRef.current.push(marker);
    });

    // 行政区覆盖圆（仅全部时显示）
    if (selectedDistrict === '全部') {
      Object.entries(DISTRICT_CENTERS).forEach(([name, [lng, lat]]) => {
        const dc = communities.filter(c => c.district === name);
        const avg = dc.length ? dc.reduce((s, c) => s + c.pricePerSqm, 0) / dc.length : 0;
        const t = getPriceTier(avg);
        new AMap.Circle({
          center: new AMap.LngLat(lng, lat),
          radius: 1200,
          fillOpacity: 0.07,
          strokeOpacity: 0.35,
          strokeColor: t.color,
          fillColor: t.color,
          map: mapInstance.current,
        });
      });
    }
  }, [filtered, selectedDistrict, mapReady]);

  const handleDistrict = (d: string) => {
    setSelectedDistrict(d);
    if (d === '全部') {
      mapInstance.current?.setCenter(JILIN_CENTER);
      mapInstance.current?.setZoom(12);
    } else {
      const c = DISTRICT_CENTERS[d];
      if (c) {
        mapInstance.current?.setCenter(c);
        mapInstance.current?.setZoom(13);
      }
    }
  };

  const handleCommunityClick = (c: CommunityPrice) => {
    setSelectedCommunity(c);
    mapInstance.current?.setCenter([c.lng, c.lat]);
    mapInstance.current?.setZoom(14);
    // 触发 marker click
    const marker = markersRef.current.find((m: any) => m.getExtData() === c);
    if (marker) marker.emit('click');
  };

  const reset = () => {
    setSelectedDistrict('全部');
    setSelectedTier('全部');
    mapInstance.current?.setCenter(JILIN_CENTER);
    mapInstance.current?.setZoom(12);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <BarChart3 size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">吉林市小区房价地图</h1>
              <p className="text-blue-100 text-sm mt-0.5">{communities.length}个小区参考均价 · 实时数据</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex flex-wrap items-center gap-5 text-sm">
            <div className="flex items-center gap-2">
              <TrendingUp size={15} className="text-blue-600" />
              <span className="text-gray-500">小区数量</span>
              <span className="font-bold text-gray-900">{filtered.length}</span>
            </div>
            <div className="hidden md:block w-px h-4 bg-gray-300" />
            <div>
              <span className="text-gray-500">小区均价 </span>
              <span className="font-bold text-red-600 text-lg">{avgPrice.toLocaleString()}</span>
              <span className="text-gray-500 text-xs"> 元/㎡</span>
            </div>
            <div className="hidden md:block w-px h-4 bg-gray-300" />
            <div>
              <span className="text-gray-500">区间 </span>
              <span className="font-bold text-gray-800">{minPrice.toLocaleString()} ~ {maxPrice.toLocaleString()}</span>
              <span className="text-gray-500 text-xs"> 元/㎡</span>
            </div>
            {(selectedDistrict !== '全部' || selectedTier !== '全部') && (
              <button onClick={reset} className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm font-medium ml-auto">
                <X size={13} /> 重置
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-1.5 text-sm text-gray-500 font-medium">
              <Filter size={13} /> 行政区
            </div>
            {districts.map(d => (
              <button
                key={d}
                onClick={() => handleDistrict(d)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  selectedDistrict === d
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {d}
              </button>
            ))}

            <div className="hidden md:block w-px h-5 bg-gray-300 mx-1" />

            <div className="flex items-center gap-1.5 text-sm text-gray-500 font-medium">
              价格段
            </div>
            <button
              onClick={() => setSelectedTier('全部')}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                selectedTier === '全部' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              全部
            </button>
            {PRICE_TIERS.map(t => (
              <button
                key={t.label}
                onClick={() => setSelectedTier(t.label)}
                className="px-3 py-1.5 rounded-full text-sm font-medium transition-all border"
                style={
                  selectedTier === t.label
                    ? { backgroundColor: t.color, borderColor: t.color, color: 'white' }
                    : { borderColor: t.color, color: t.color }
                }
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="relative">
        {/* 图例 */}
        <div className="absolute top-3 right-3 z-20 bg-white/95 backdrop-blur rounded-xl shadow-lg p-3 text-xs">
          <div className="font-semibold text-gray-700 mb-2">元/㎡</div>
          {PRICE_TIERS.map(t => (
            <div key={t.label} className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
              <span className="text-gray-600">{t.label}</span>
            </div>
          ))}
        </div>

        {/* 地图容器 */}
        <div className="h-[55vh] md:h-[65vh] w-full">
          <div ref={mapContainer} className="w-full h-full" />
        </div>

        {/* 小区列表 */}
        <div className="bg-white border-t border-gray-200">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="text-sm font-semibold text-gray-700 mb-3">
              小区列表（{filtered.length}）
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 max-h-52 overflow-y-auto">
              {filtered.map(c => {
                const tier = getPriceTier(c.pricePerSqm);
                return (
                  <button
                    key={c.name}
                    onClick={() => handleCommunityClick(c)}
                    className={`text-left px-3 py-2 rounded-lg border text-sm transition-all hover:shadow-md ${
                      selectedCommunity?.name === c.name
                        ? 'border-blue-400 bg-blue-50'
                        : 'border-gray-100 bg-gray-50 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-medium text-gray-800 truncate">{c.name}</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tier.color }} />
                      <span className="text-red-600 font-semibold text-xs">{c.pricePerSqm.toLocaleString()}</span>
                    </div>
                    <div className="text-xs text-gray-400">{c.district}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
