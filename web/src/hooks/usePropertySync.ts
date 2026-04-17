/**
 * 数据同步钩子 - 用于前台页面监听后台管理的数据变化
 * 使用 localStorage + COS 云端 + 轮询实现实时同步
 */

import { useState, useEffect, useRef } from 'react';
import { Property, properties as seedData } from '../data/mockData';
import { fetchCloudProperties } from '../services/cosService';

const STORAGE_KEY = 'daikan_admin_properties';

// 迁移字段：补 createdAt，并统一 propertyType → type
function migrateProperty(p: any): Property {
  return {
    ...p,
    // 统一字段名（COS数据用 propertyType，代码用 type）
    type: p.type || p.propertyType || '二手房',
    propertyType: p.propertyType || p.type || '二手房',
    // 补 createdAt
    createdAt: p.createdAt || seedData.find((s: any) => s.id === p.id)?.createdAt || '2026-04-10',
  };
}

// 迁移 createdAt 字段
function migrateCreatedAt(data: Property[]): Property[] {
  return data.map(p => migrateProperty(p));
}

// 加载房源数据 - 优先从云端，其次本地，永不返回种子数据
export async function loadPropertiesAsync(): Promise<Property[]> {
  // 1. 先从云端获取
  try {
    const cloudData = await fetchCloudProperties();
    if (cloudData && cloudData.length > 0) {
      const migrated = migrateCreatedAt(cloudData);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch { /* ignore */ }

  // 2. 云端没有，从本地获取
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.length > 0) return migrateCreatedAt(parsed);
    }
  } catch { /* ignore */ }

  // 3. 彻底废弃种子数据，返回空数组（前台不显示任何房源，比显示错误数据好）
  console.warn('[usePropertySync] 所有数据源均无可用数据，返回空数组');
  return [];
}

// 兼容旧代码的同步版本（不再使用种子数据）
export function loadProperties(): Property[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.length > 0) return migrateCreatedAt(parsed);
    }
  } catch { /* ignore */ }
  return [];
}

// 订阅数据变化 - 每秒轮询检查
export function usePropertySync() {
  const [properties, setProperties] = useState<Property[]>(() => {
    // 初始化时从 localStorage 读取，避免首次渲染为空
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.length > 0) return migrateCreatedAt(parsed);
      }
    } catch { /* ignore */ }
    return [];
  });
  const [loading, setLoading] = useState(false); // 初始不用loading，localStorage已有兜底数据
  const lastDataRef = useRef<string>('');
  const initRef = useRef(false);

  useEffect(() => {
    // 初始化 - 从云端获取最新数据
    if (!initRef.current) {
      initRef.current = true;
      fetchCloudProperties().then(data => {
        console.log('[usePropertySync] COS返回数据条数:', data.length);
        const migrated = migrateCreatedAt(data);
        setProperties(migrated);
        lastDataRef.current = JSON.stringify(migrated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      }).catch(err => {
        console.error('[usePropertySync] COS读取失败:', err);
      });
    }

    // 高频轮询 - 每 1 秒检查一次
    const interval = setInterval(async () => {
      const currentData = await fetchCloudProperties();
      const migrated = migrateCreatedAt(currentData);
      const currentStr = JSON.stringify(migrated);
      
      // 比较数据是否有变化
      if (currentStr !== lastDataRef.current) {
        console.log('[usePropertySync] 检测到数据变化，更新UI');
        lastDataRef.current = currentStr;
        setProperties(migrated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return { properties, loading };
}
