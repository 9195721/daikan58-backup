import { useEffect, useRef, useState } from 'react';
import { MapPin, Loader2 } from 'lucide-react';

const TENCENT_MAP_KEY = 'NGYBZ-ZUBCT-DOBXW-VY66F-OYMMJ-RKBBF';

// 吉林市各区域中心点坐标（兜底用）
const DISTRICT_CENTERS: Record<string, { lat: number; lng: number }> = {
  '船营区': { lat: 43.8348, lng: 126.5608 },
  '昌邑区': { lat: 43.8508, lng: 126.5663 },
  '龙潭区': { lat: 43.9108, lng: 126.5603 },
  '丰满区': { lat: 43.8138, lng: 126.5583 },
  '高新区': { lat: 43.8288, lng: 126.5983 },
  '经开区': { lat: 43.8698, lng: 126.5893 },
  '舒兰市': { lat: 44.4167, lng: 126.9650 },
  '磐石市': { lat: 42.9423, lng: 126.0440 },
  '蛟河市': { lat: 43.7236, lng: 127.3442 },
};

interface MapComponentProps {
  community: string;
  district: string;
}

interface GeoResult {
  lat: number;
  lng: number;
  address: string;
  precise: boolean;
}

// 腾讯地图 WebService 地理编码（JSONP）
function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    const cb = '__geoCB_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    const url = `https://apis.map.qq.com/ws/geocoder/v1/?address=${encodeURIComponent(address)}&key=${TENCENT_MAP_KEY}&output=jsonp&callback=${cb}`;

    const timer = setTimeout(() => {
      cleanup();
      resolve(null);
    }, 7000);

    const cleanup = () => {
      clearTimeout(timer);
      delete (window as any)[cb];
      const el = document.getElementById(cb);
      if (el) el.remove();
    };

    (window as any)[cb] = (data: any) => {
      cleanup();
      if (data && data.status === 0 && data.result && data.result.location) {
        resolve({ lat: data.result.location.lat, lng: data.result.location.lng });
      } else {
        resolve(null);
      }
    };

    const script = document.createElement('script');
    script.id = cb;
    script.src = url;
    script.onerror = () => { cleanup(); resolve(null); };
    document.head.appendChild(script);
  });
}

export default function MapComponent({ community, district }: MapComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null); // 地图实例
  const [geo, setGeo] = useState<GeoResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const initKeyRef = useRef(0);
  const mapLoadedRef = useRef(false);

  // 1. 地理编码
  useEffect(() => {
    let cancelled = false;
    initKeyRef.current += 1;
    const myKey = initKeyRef.current;

    const run = async () => {
      setLoading(true);
      const addr = `${community}吉林${district}`;
      try {
        const coords = await geocodeAddress(addr);
        if (cancelled || myKey !== initKeyRef.current) return;

        if (coords) {
          setGeo({ lat: coords.lat, lng: coords.lng, address: community + '（' + district + '）', precise: true });
        } else {
          const dk = Object.keys(DISTRICT_CENTERS).find(d => district.includes(d) || d.includes(district));
          const c = dk ? DISTRICT_CENTERS[dk] : { lat: 43.8377, lng: 126.5494 };
          setGeo({ lat: c.lat + (Math.random() - 0.5) * 0.005, lng: c.lng + (Math.random() - 0.5) * 0.005, address: community + '（' + district + '）', precise: false });
        }
      } catch {
        if (!cancelled && myKey === initKeyRef.current) {
          const dk = Object.keys(DISTRICT_CENTERS).find(d => district.includes(d) || d.includes(district));
          const c = dk ? DISTRICT_CENTERS[dk] : { lat: 43.8377, lng: 126.5494 };
          setGeo({ lat: c.lat + (Math.random() - 0.5) * 0.005, lng: c.lng + (Math.random() - 0.5) * 0.005, address: community + '（' + district + '）', precise: false });
        }
      } finally {
        if (!cancelled && myKey === initKeyRef.current) setLoading(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [community, district]);

  // 2. 初始化腾讯地图（v1 JavaScript API，非 GL 版本）
  useEffect(() => {
    if (mapLoadedRef.current) return;
    mapLoadedRef.current = true;

    const tryInit = () => {
      const qq = (window as any).qq;
      if (!qq || !qq.maps || !containerRef.current) {
        setTimeout(tryInit, 500);
        return;
      }

      const container = containerRef.current;
      // 强制设置容器尺寸，确保地图能渲染
      if (container.clientWidth === 0) {
        setTimeout(tryInit, 300);
        return;
      }

      try {
        const defaultCenter = new (qq.maps as any).LatLng(43.8377, 126.5494);
        mapRef.current = new (qq.maps as any).Map(container, {
          center: defaultCenter,
          zoom: 14,
        });
        setMapReady(true);
      } catch (e) {
        console.error('[Map] init error:', e);
        setMapError('地图初始化失败');
        mapLoadedRef.current = false;
      }
    };

    const sdkKey = 'tmap-sdk';

    if (!(window as any).qq?.maps) {
      const s = document.createElement('script');
      s.id = sdkKey;
      s.src = `https://map.qq.com/api/js?v=2.exp&key=${TENCENT_MAP_KEY}&callback=__tmapReady`;
      s.onerror = () => {
        mapLoadedRef.current = false;
        setMapError('地图服务加载失败，请检查网络');
      };

      // 等 SDK 加载完成后触发初始化
      (window as any).__tmapReady = tryInit;
      document.head.appendChild(s);
    } else {
      tryInit();
    }
  }, []);

  // 3. 坐标更新后移动地图并添加标记
  useEffect(() => {
    if (!geo || !mapRef.current) return;

    const qq = (window as any).qq;
    if (!qq) return;

    const map = mapRef.current;

    try {
      const center = new (qq.maps as any).LatLng(geo.lat, geo.lng);
      map.setCenter(center);
      map.setZoom(16);

      // 清除旧标记层
      if ((map as any)._markerLayer) {
        (map as any)._markerLayer.setMap(null);
      }
      if ((map as any)._infoWin) {
        (map as any)._infoWin.close();
      }

      // 添加房源标记
      const marker = new (qq.maps as any).Marker({
        position: center,
        map,
        title: community,
      });
      (map as any)._markerLayer = marker;

      // 估算位置显示信息窗
      if (!geo.precise) {
        const infoWin = new (qq.maps as any).InfoWindow({
          content: `<div style="padding:6px 10px;font-size:12px;">
            <b>${community}</b><br/><span style="color:#999;font-size:11px;">估算位置</span>
          </div>`,
          position: center,
          pixelOffset: new (qq.maps as any).Size(0, -40),
        });
        infoWin.open(map, center);
        (map as any)._infoWin = infoWin;
      }
    } catch (e) {
      console.error('[Map] update error:', e);
    }
  }, [geo, community]);

  // 清理
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        try { mapRef.current = null; } catch (_) {}
      }
    };
  }, []);

  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-sm">
      {/* Header */}
      <div className="px-5 pt-4 pb-2">
        <h2 className="font-bold text-gray-800 text-base flex items-center gap-2">
          <MapPin size={18} className="text-primary-600" />
          小区位置
          {!loading && geo && geo.precise && (
            <span className="ml-1 text-xs text-green-500 font-normal">✓ 精准定位</span>
          )}
          {!loading && geo && !geo.precise && (
            <span className="ml-1 text-xs text-gray-400 font-normal">（估算位置）</span>
          )}
        </h2>
      </div>

      {/* Community info */}
      {geo && (
        <div className="px-5 pb-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-gray-700">{community}</div>
            <div className="text-xs text-gray-400 mt-0.5">{geo.address}</div>
          </div>
          <a
            href={`https://map.qq.com/?keyword=${encodeURIComponent(community + '吉林' + district)}`}
            target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs bg-primary-100 text-primary-700 px-3 py-1.5 rounded-full hover:bg-primary-200 transition-colors font-medium"
          >
            <MapPin size={14} />
            查看位置
          </a>
        </div>
      )}

      {/* Map */}
      <div className="relative">
        <div
          id="qq-map-container"
          ref={containerRef}
          style={{ width: '100%', height: '320px', background: '#e8f0fe' }}
        />

        {/* Loading */}
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 z-10">
            <Loader2 size={28} className="text-primary-500 animate-spin mb-2" />
            <span className="text-sm text-gray-500">正在定位小区位置...</span>
          </div>
        )}

        {/* Error */}
        {mapError && !loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50 z-10">
            <MapPin size={32} className="text-gray-300 mb-2" />
            <span className="text-sm text-gray-400">{mapError}</span>
            <a href={`https://map.qq.com/?keyword=${encodeURIComponent(community + '吉林')}`}
              target="_blank" rel="noopener noreferrer"
              className="mt-2 text-xs text-primary-500 hover:underline">
              在腾讯地图网页版查看 →
            </a>
          </div>
        )}

        {/* Brand */}
        {!loading && !mapError && (
          <div className="absolute bottom-1 right-1 z-10">
            <a href="https://lbs.qq.com/" target="_blank" rel="noopener noreferrer"
              className="text-[10px] text-gray-300 hover:text-gray-400">腾讯地图</a>
          </div>
        )}
      </div>

      {/* Navigation */}
      {geo && (
        <div className="flex gap-2 px-4 pb-4 pt-3">
          <a
            href={`https://map.qq.com/?keyword=${encodeURIComponent(community + ' ' + district)}`}
            target="_blank" rel="noopener noreferrer"
            className="flex-1 text-center text-xs bg-primary-50 text-primary-600 py-2.5 rounded-lg hover:bg-primary-100 transition-colors font-medium"
          >
            🧭 导航到小区
          </a>
          <a
            href={`https://map.qq.com/?keyword=${encodeURIComponent(community + ' ' + district)}`}
            target="_blank" rel="noopener noreferrer"
            className="flex-1 text-center text-xs bg-blue-50 text-blue-600 py-2.5 rounded-lg hover:bg-blue-100 transition-colors font-medium"
          >
            🗺️ 在地图中查看
          </a>
        </div>
      )}
    </div>
  );
}
