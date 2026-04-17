/**
 * 本地数据读取服务
 * 从 localStorage 读取网站数据供 AI 客服使用
 * 优先级：COS API（实时）> localStorage > mockData 兜底
 */

// 数据存储 Key
const STORAGE_KEY = 'daikan_admin_properties';
const OWNERS_STORAGE_KEY = 'daikan_admin_owners';
const BUYERS_STORAGE_KEY = 'daikan_admin_buyers';

// mockData 作为最后兜底
import { properties as seedData, JL_DISTRICTS, communities } from '../data/mockData';
import type { Property } from '../data/mockData';

// COS 数据缓存（异步加载后写入，sync 读取时可复用）
let cosDataCache: SiteData | null = null;

// ==================== 公开类型 ====================

// 房主登记接口
export interface Owner {
  id: number;
  name: string;
  phone: string;
  wechat?: string;
  propertyType: '出售' | '出租';
  propertyInfo: string;
  district?: string;
  price?: string;
  notes?: string;
  createdAt: string;
}

// 客户登记接口
export interface Buyer {
  id: number;
  name: string;
  phone: string;
  wechat?: string;
  wantType: '买房' | '租房';
  district?: string;
  community?: string;
  rooms?: string;
  area?: string;
  budget?: string;
  notes?: string;
  createdAt: string;
}

// 网站数据汇总
export interface SiteData {
  properties: Property[];
  owners: Owner[];
  buyers: Buyer[];
  districts: typeof JL_DISTRICTS;
  communities: typeof communities;
  stats: {
    totalProperties: number;
    saleProperties: number;
    rentProperties: number;
    totalOwners: number;
    totalBuyers: number;
    averagePrice: number;
  };
}

// ==================== 核心逻辑 ====================

/**
 * 计算统计数据
 */
function computeStats(properties: Property[], owners: Owner[], buyers: Buyer[]): SiteData['stats'] {
  const saleProperties = properties.filter(p => p.type === '二手房' || p.type === '新房');
  const rentProperties = properties.filter(p => p.type === '租房');
  const totalPrice = saleProperties.reduce((sum, p) => {
    return sum + parsePrice(p.price);
  }, 0);
  const avgPrice = saleProperties.length > 0 ? totalPrice / saleProperties.length : 0;

  return {
    totalProperties: properties.length,
    saleProperties: saleProperties.length,
    rentProperties: rentProperties.length,
    totalOwners: owners.length,
    totalBuyers: buyers.length,
    averagePrice: Math.round(avgPrice * 100) / 100,
  };
}

/**
 * 构建 SiteData 对象
 */
function buildSiteData(properties: Property[], owners: Owner[], buyers: Buyer[]): SiteData {
  return {
    properties,
    owners,
    buyers,
    districts: JL_DISTRICTS,
    communities,
    stats: computeStats(properties, owners, buyers),
  };
}

// ==================== 异步优先加载（COS > localStorage > mockData）====================

/**
 * 异步加载真实数据（优先级：COS > localStorage）
 * 用于 AI 客服预加载数据
 */
export async function readLocalDataAsync(): Promise<SiteData> {
  if (typeof window === 'undefined') {
    return buildSiteData(seedData, [], []);
  }

  let properties: Property[] = seedData;
  let owners: Owner[] = [];
  let buyers: Buyer[] = [];

  // 优先级1：尝试 COS API
  try {
    const { fetchCloudProperties, fetchCloudOwners, fetchCloudBuyers } = await import('./cosService');
    const [cosProps, cosOwners, cosBuyers] = await Promise.all([
      fetchCloudProperties(),
      fetchCloudOwners(),
      fetchCloudBuyers(),
    ]);

    if (cosProps.length > 0) {
      properties = cosProps;
    }
    if (cosOwners.length > 0) {
      owners = cosOwners;
    }
    if (cosBuyers.length > 0) {
      buyers = cosBuyers;
    }

    // 成功取到 COS 数据，更新缓存并直接返回
    if (cosProps.length > 0 || cosOwners.length > 0 || cosBuyers.length > 0) {
      const data = buildSiteData(properties, owners, buyers);
      cosDataCache = data;
      return data;
    }
  } catch (e) {
    console.warn('[readLocalData] COS 读取失败，降级到 localStorage:', e);
  }

  // 优先级2：localStorage
  try {
    const storedProps = localStorage.getItem(STORAGE_KEY);
    if (storedProps) {
      const parsed = JSON.parse(storedProps);
      if (Array.isArray(parsed) && parsed.length > 0) {
        properties = parsed;
      }
    }
  } catch (e) {
    console.warn('[readLocalData] localStorage 读取失败:', e);
  }

  try {
    const storedOwners = localStorage.getItem(OWNERS_STORAGE_KEY);
    if (storedOwners) {
      owners = JSON.parse(storedOwners);
    }
  } catch (e) {
    console.warn('[readLocalData] localStorage owners 读取失败:', e);
  }

  try {
    const storedBuyers = localStorage.getItem(BUYERS_STORAGE_KEY);
    if (storedBuyers) {
      buyers = JSON.parse(storedBuyers);
    }
  } catch (e) {
    console.warn('[readLocalData] localStorage buyers 读取失败:', e);
  }

  const data = buildSiteData(properties, owners, buyers);
  cosDataCache = data;
  return data;
}

// ==================== 同步读取（缓存优先 > mockData 兜底）====================

/**
 * 同步读取数据
 * 优先返回缓存的 COS 数据（异步加载后写入），没有则返回 mockData 兜底
 * 用于需要同步返回的场景（UI 渲染等）
 */
export function readLocalData(): SiteData {
  if (cosDataCache) {
    return cosDataCache;
  }
  return buildSiteData(seedData, [], []);
}

// ==================== 工具函数 ====================

/**
 * 安全地将 price 字段转为数字（兼容 string 和 number 类型）
 */
export function parsePrice(price: string | number): number {
  if (typeof price === 'number') return price;
  return parseFloat(String(price).replace(/[^0-9.]/g, '')) || 0;
}

/**
 * 格式化房源信息为文本（用于AI回答）
 */
export function formatPropertiesForAI(properties: Property[], limit = 5): string {
  if (properties.length === 0) {
    return '暂无符合条件的房源';
  }

  const list = properties.slice(0, limit).map((p, i) => {
    return `${i + 1}. 【${p.type}】${p.title}
   小区：${p.community} | 区域：${p.district}
   户型：${p.rooms} | 面积：${p.area}㎡
   价格：${p.price} ${p.priceUnit}
   特色：${p.tags.join('、')}`;
  }).join('\n\n');

  const more = properties.length > limit ? `\n\n...还有 ${properties.length - limit} 套房源，详情请查看网站或联系客服。` : '';
  return list + more;
}

/**
 * 搜索房源
 */
export function searchProperties(query: string, type?: string): Property[] {
  const data = readLocalData();
  let results = data.properties;

  if (type) {
    results = results.filter(p => p.type === type);
  }

  if (query) {
    const lowerQuery = query.toLowerCase();
    results = results.filter(p =>
      p.title.toLowerCase().includes(lowerQuery) ||
      p.community.toLowerCase().includes(lowerQuery) ||
      p.district.toLowerCase().includes(lowerQuery) ||
      p.tags.some(t => t.toLowerCase().includes(lowerQuery))
    );
  }

  return results;
}

/**
 * 获取区域统计
 */
export function getDistrictStats(): { district: string; count: number; avgPrice: number }[] {
  const data = readLocalData();
  const stats: Record<string, { count: number; totalPrice: number }> = {};

  data.properties
    .filter(p => p.type === '二手房' || p.type === '新房')
    .forEach(p => {
      if (!stats[p.district]) {
        stats[p.district] = { count: 0, totalPrice: 0 };
      }
      stats[p.district].count++;
      stats[p.district].totalPrice += parsePrice(p.price);
    });

  return Object.entries(stats)
    .map(([district, { count, totalPrice }]) => ({
      district,
      count,
      avgPrice: count > 0 ? Math.round(totalPrice / count * 100) / 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);
}
