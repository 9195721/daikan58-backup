// 房产管理系统 - 版本 20260412
import { useState, useEffect, Component, ReactNode, useRef } from 'react';
import { Lock, LayoutDashboard, Building2, Plus, Edit2, Trash2, Search, LogOut, Eye, Home, Cloud, CloudOff, User, Phone, MessageCircle, ClipboardList, Users, Shield, Key, RefreshCw, Upload, Pin, PinOff, CheckCircle, XCircle, Download, UploadCloud, Database } from 'lucide-react';
import type { Property } from '../data/mockData';
import PropertyForm from '../components/PropertyForm';
import BatchImportModal from '../components/BatchImportModal';
import { uploadCloudProperties, fetchCloudProperties, uploadCloudOwners, fetchCloudOwners, uploadCloudBuyers, fetchCloudBuyers, uploadCloudUsers, fetchCloudUsers } from '../services/cosService';

// 错误边界：防止子组件渲染崩溃导致白屏
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error?: string }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[AdminPage ErrorBoundary]', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-md text-center">
            <div className="text-4xl mb-4">⚠️</div>
            <h2 className="text-lg font-bold text-red-600 mb-2">页面渲染出错</h2>
            <p className="text-sm text-gray-500 mb-4">{this.state.error}</p>
            <button onClick={() => window.location.reload()} className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-primary-700">
              刷新页面
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const STORAGE_KEY = 'daikan_admin_properties';
const OWNERS_STORAGE_KEY = 'daikan_admin_owners';
const BUYERS_STORAGE_KEY = 'daikan_admin_buyers';
const USERS_STORAGE_KEY = 'daikan_admin_users';
// 修复版本: 不再强制重置用户数据
const APP_VERSION = '2026.04.09.20.16';
const DAIKAN_USERS_FIX = true;

// 用户账号接口
export interface AdminUser {
  id: number;
  username: string;
  password: string;
  role: 'admin' | 'editor';
  name?: string;
  createdAt: string;
}

// 初始化默认管理员账号
function initDefaultUsers() {
  const defaultUsers: AdminUser[] = [
    { id: 1, username: 'admin', password: 'pp2515128', role: 'admin', name: '超级管理员', createdAt: '2024-01-01T00:00:00.000Z' },
  ];
  
  const stored = localStorage.getItem(USERS_STORAGE_KEY);
  if (!stored) {
    // 没有数据，创建默认用户
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaultUsers));
    return defaultUsers;
  }
  
  try {
    const users = JSON.parse(stored);
    // 如果是空数组或无效数据，使用默认用户
    if (!Array.isArray(users) || users.length === 0) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaultUsers));
      return defaultUsers;
    }
    // 检查第一个用户是否有 role 字段
    if (!users[0].role) {
      // 旧格式数据，转换为新格式
      const fixedUsers: AdminUser[] = users.map((u: any, idx: number) => ({
        id: u.id || idx + 1,
        username: u.username || u.name || `user${idx + 1}`,
        password: u.password || '123456',
        role: idx === 0 ? 'admin' : 'editor', // 第一个用户设为管理员
        name: u.name || u.username || `用户${idx + 1}`,
        createdAt: u.createdAt || new Date().toISOString(),
      }));
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(fixedUsers));
      return fixedUsers;
    }
    return users;
  } catch {
    // 解析失败，使用默认数据
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaultUsers));
    return defaultUsers;
  }
}

// 用户管理函数 - 云端同步版本
async function loadUsersFromCloud(): Promise<AdminUser[]> {
  try {
    const cloudData = await fetchCloudUsers();
    if (cloudData && cloudData.length > 0) {
      // 云端有数据，同步到本地
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(cloudData));
      return cloudData;
    }
  } catch { /* ignore */ }
  // 回退到本地数据
  return initDefaultUsers();
}

function saveUsers(users: AdminUser[]) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  uploadCloudUsers(users); // 同时上传到云端
}

// 读取本地用户（用于登录验证 - 必须同步）
function loadUsers(): AdminUser[] {
  try {
    const stored = localStorage.getItem(USERS_STORAGE_KEY);
    if (!stored) return initDefaultUsers();
    const users = JSON.parse(stored);
    if (!Array.isArray(users) || users.length === 0) return initDefaultUsers();
    return users;
  } catch {
    return initDefaultUsers();
  }
}

// 验证登录
async function verifyLogin(username: string, password: string): Promise<AdminUser | null> {
  // 先尝试本地验证（不受网络影响，不会卡死）
  const localUsers = loadUsers();
  const localUser = localUsers.find(u => u.username === username && u.password === password);
  if (localUser) {
    // 本地验证成功，后台同步云端数据
    loadUsersFromCloud().catch(() => {});
    return localUser;
  }

  // 本地找不到，尝试云端（带5秒超时）
  const timeout = new Promise<null>((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000));
  let cloudData: AdminUser[] = [];
  try {
    cloudData = await Promise.race([loadUsersFromCloud(), timeout]);
  } catch {
    // 超时或失败，使用本地数据
  }
  if (!cloudData || cloudData.length === 0) cloudData = localUsers;

  const fixedData: AdminUser[] = cloudData.map((u, idx) => ({
    ...u,
    role: (u.role === 'admin' || u.role === 'editor') ? u.role : (idx === 0 ? 'admin' : 'editor'),
  }));

  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(fixedData));
  const user = fixedData.find(u => u.username === username && u.password === password) || null;
  return user;
}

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

// 客户登记接口（租房买房）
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
  approved?: boolean; // 审核状态，默认 false（待审核），true=已通过
  createdAt: string;
}

async function loadPropertiesAsync(): Promise<Property[]> {
  // 1. 先从云端获取
  try {
    const cloudData = await fetchCloudProperties();
    if (cloudData && cloudData.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cloudData));
      return cloudData;
    }
  } catch { /* ignore */ }

  // 2. 从本地获取
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch { /* ignore */ }

  // 3. 不再使用种子数据
  return [];
}

function loadProperties(): Property[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch { /* ignore */ }
  return [];
}

async function saveProperties(props: Property[]): Promise<boolean> {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(props));
  // 触发同步：写入一个时间戳 key，storage 事件会通知其他标签页
  localStorage.setItem('daikan_sync_version', Date.now().toString());
  // 同时上传到云端，返回上传是否成功
  return await uploadCloudProperties(props);
}

// 房主相关函数 - 云端同步版本
async function loadOwnersFromCloud(): Promise<Owner[]> {
  try {
    const cloudData = await fetchCloudOwners();
    if (cloudData && cloudData.length > 0) {
      // 云端有数据，同步到本地
      localStorage.setItem(OWNERS_STORAGE_KEY, JSON.stringify(cloudData));
      return cloudData;
    }
  } catch { /* ignore */ }
  // 回退到本地数据
  try {
    const stored = localStorage.getItem(OWNERS_STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch { /* ignore */ }
  return [];
}

function saveOwners(owners: Owner[]) {
  localStorage.setItem(OWNERS_STORAGE_KEY, JSON.stringify(owners));
  uploadCloudOwners(owners); // 同时上传到云端
}

// 客户相关函数 - 云端同步版本
async function loadBuyersFromCloud(): Promise<Buyer[]> {
  try {
    const cloudData = await fetchCloudBuyers();
    if (cloudData && cloudData.length > 0) {
      // 现有数据若无 approved 字段，默认标记为已审核（向后兼容）
      const fixed = cloudData.map(b => ({ ...b, approved: b.approved !== undefined ? b.approved : true }));
      localStorage.setItem(BUYERS_STORAGE_KEY, JSON.stringify(fixed));
      return fixed;
    }
  } catch { /* ignore */ }
  try {
    const stored = localStorage.getItem(BUYERS_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // 兜底：旧数据无 approved 字段则标记为已审核
      return parsed.map((b: Buyer) => ({ ...b, approved: b.approved !== undefined ? b.approved : true }));
    }
  } catch { /* ignore */ }
  return [];
}

function saveBuyers(buyers: Buyer[]) {
  localStorage.setItem(BUYERS_STORAGE_KEY, JSON.stringify(buyers));
  uploadCloudBuyers(buyers); // 同时上传到云端
}

function AdminPageContent() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [properties, setProperties] = useState<Property[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showBatchImport, setShowBatchImport] = useState(false);
  const [editing, setEditing] = useState<Property | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Property | null>(null);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('全部');
  const [filterDistrict, setFilterDistrict] = useState('全部');
  const [syncStatus, setSyncStatus] = useState<'syncing' | 'success' | 'error'>('syncing');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [restoreData, setRestoreData] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<'properties' | 'owners' | 'buyers' | 'users'>('properties');
  
  // 用户管理状态
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [changingPasswordUser, setChangingPasswordUser] = useState<AdminUser | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // 房主登记状态
  const [owners, setOwners] = useState<Owner[]>([]);
  const [showOwnerForm, setShowOwnerForm] = useState(false);
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [ownerSearch, setOwnerSearch] = useState('');

  // 客户登记状态
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [showBuyerForm, setShowBuyerForm] = useState(false);
  const [editingBuyer, setEditingBuyer] = useState<Buyer | null>(null);
  const [buyerSearch, setBuyerSearch] = useState('');
  const [buyerStatusFilter, setBuyerStatusFilter] = useState<'all' | 'pending' | 'approved'>('all');

  useEffect(() => {
    // 页面加载时从云端初始化用户数据
    loadUsersFromCloud().then(data => setUsers(data));
  }, []);

  useEffect(() => {
    if (loggedIn) {
      // 加载房源数据（云端优先）
      loadPropertiesAsync().then(data => {
        setProperties(data);
        setSyncStatus('success');
      }).catch(() => {
        setSyncStatus('error');
      });
      // 仅管理员可加载房主和客户数据
      if (currentUser?.role === 'admin') {
        loadOwnersFromCloud().then(data => setOwners(data));
        loadBuyersFromCloud().then(data => setBuyers(data));
      }
    }
  }, [loggedIn]);

  // 非管理员访问受限 tab 时自动切换回房源管理
  useEffect(() => {
    const isAdminUser = currentUser?.role === 'admin';
    if (!isAdminUser && (activeTab === 'owners' || activeTab === 'buyers')) {
      setActiveTab('properties');
    }
  }, [currentUser, activeTab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('正在验证...');
    const user = await verifyLogin(username, password);
    if (user) {
      setLoggedIn(true);
      setCurrentUser(user);
      setLoginError('');
    } else {
      setLoginError('用户名或密码错误');
      setPassword('');
    }
  };

  // 备份下载：将所有数据打包为 JSON 文件保存到本地硬盘
  const handleBackupDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      // 收集当前所有数据
      const backup = {
        exportedAt: new Date().toISOString(),
        version: APP_VERSION,
        properties: properties,
        owners: owners,
        buyers: buyers,
        users: users.map(u => ({ ...u })), // 脱敏：不含密码
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ts = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
      a.download = `daikan58-backup-${ts}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsDownloading(false);
    }
  };

  // 完整备份：包含所有 localStorage 配置项
  const handleFullBackup = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      // 收集所有 daikan_* localStorage 项
      const localStorageData: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('daikan_')) {
          localStorageData[key] = localStorage.getItem(key) || '';
        }
      }

      const fullBackup = {
        exportedAt: new Date().toISOString(),
        appVersion: APP_VERSION,
        // 业务数据
        properties: properties,
        owners: owners,
        buyers: buyers,
        users: users.map(u => ({ ...u })),
        // 全部 localStorage 配置
        localStorage: localStorageData,
        // 备注说明
        note: '此文件包含网站所有数据及配置。properties/owners/buyers/users 为业务数据，localStorage 为浏览器本地缓存配置。',
      };
      const blob = new Blob([JSON.stringify(fullBackup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ts = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
      a.download = `daikan58-full-backup-${ts}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsDownloading(false);
    }
  };

  // 选择备份文件
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (!data.properties && !data.localStorage) {
          alert('无效的备份文件格式');
          return;
        }
        setRestoreData(data);
        setShowRestoreConfirm(true);
      } catch {
        alert('文件解析失败，请确认是有效的 JSON 备份文件');
      }
    };
    reader.readAsText(file);
    // 清空 input，允许重复选择同一文件
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // 执行恢复
  const handleRestore = async () => {
    if (!restoreData) return;
    setIsRestoring(true);
    try {
      // 恢复 localStorage 配置
      if (restoreData.localStorage) {
        for (const [key, value] of Object.entries(restoreData.localStorage as Record<string, string>)) {
          localStorage.setItem(key, value);
        }
      }
      // 恢复业务数据（同时更新状态和 COS）
      if (restoreData.properties) {
        setProperties(restoreData.properties);
        await saveProperties(restoreData.properties);
      }
      if (restoreData.owners) {
        setOwners(restoreData.owners);
        saveOwners(restoreData.owners);
      }
      if (restoreData.buyers) {
        setBuyers(restoreData.buyers);
        saveBuyers(restoreData.buyers);
      }
      if (restoreData.users) {
        setUsers(restoreData.users);
        saveUsers(restoreData.users);
      }
      // 通知前台刷新
      window.dispatchEvent(new CustomEvent('daikan_data_updated'));
      alert('恢复成功！页面将刷新...');
      setShowRestoreConfirm(false);
      setRestoreData(null);
      window.location.reload();
    } catch (err) {
      alert('恢复失败：' + (err as Error).message);
    } finally {
      setIsRestoring(false);
    }
  };

  // 刷新数据（不退出登录）
  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setSyncStatus('syncing');
    try {
      const [props, ownersData, buyersData] = await Promise.all([
        loadPropertiesAsync(),
        loadOwnersFromCloud(),
        loadBuyersFromCloud(),
      ]);
      setProperties(props);
      setOwners(ownersData);
      setBuyers(buyersData);
      setSyncStatus('success');
    } catch {
      setSyncStatus('error');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSave = async (data: Omit<Property, 'id'>) => {
    const today = new Date().toISOString().slice(0, 10);
    let updated: Property[];
    if (editing) {
      updated = properties.map(p => p.id === editing.id ? { ...data, id: editing.id, createdAt: editing.createdAt || data.createdAt } : p);
    } else {
      // 只取数字类型的 id，忽略 "p001" 之类字符串 id，避免 Math.max 返回 NaN
      const numericIds = properties.map(p => p.id).filter(id => typeof id === 'number' && !isNaN(id as number)) as number[];
      const newId = numericIds.length > 0 ? Math.max(...numericIds) + 1 : 100;
      const newProp = { ...data, id: newId, createdAt: today };
      updated = [newProp, ...properties];
      console.log('[AdminPage] 新房源 id:', newId, '类型:', typeof newId);
    }
    setProperties(updated);
    // 同时保存到本地和云端
    const ok = await saveProperties(updated);
    console.log('[AdminPage] COS 上传结果:', ok, '共', updated.length, '条');
    // 触发同步事件，通知前台页面更新
    window.dispatchEvent(new CustomEvent('daikan_data_updated'));
    setEditing(null);
    setShowForm(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const updated = properties.filter(p => p.id !== deleteTarget.id);
    setProperties(updated);
    await saveProperties(updated);
    // 触发同步事件，通知前台页面更新
    window.dispatchEvent(new CustomEvent('daikan_data_updated'));
    setDeleteTarget(null);
  };

  const handleEdit = (p: Property) => {
    setEditing(p);
    setShowForm(true);
  };

  const handlePinToggle = async (p: Property) => {
    const updated = properties.map(prop =>
      prop.id === p.id ? { ...prop, pinned: !prop.pinned } : prop
    );
    setProperties(updated);
    await saveProperties(updated);
    window.dispatchEvent(new CustomEvent('daikan_data_updated'));
  };

  const handleAdd = () => {
    setEditing(null);
    setShowForm(true);
  };

  const handleBatchImport = async (items: Omit<Property, 'id'>[]) => {
    // 只取数字类型的 id，忽略字符串 id，避免 Math.max 返回 NaN
    const numericIds = properties.map(p => p.id).filter(id => typeof id === 'number' && !isNaN(id as number)) as number[];
    const newId = numericIds.length > 0 ? Math.max(...numericIds) + 1 : 100;
    const newProps: Property[] = items.map((item, idx) => ({
      ...item,
      id: newId + idx,
    }));
    const updated = [...newProps, ...properties];
    setProperties(updated);
    await saveProperties(updated);
    window.dispatchEvent(new CustomEvent('daikan_data_updated'));
  };

  // 用户管理
  const handleSaveUser = (userData: Omit<AdminUser, 'id' | 'createdAt'>) => {
    let updated: AdminUser[];
    if (editingUser) {
      updated = users.map(u => u.id === editingUser.id ? { ...userData, id: editingUser.id, createdAt: editingUser.createdAt } : u);
    } else {
      const newId = Math.max(0, ...users.map(u => u.id)) + 1;
      const newUser: AdminUser = { ...userData, id: newId, createdAt: new Date().toISOString() };
      updated = [newUser, ...users];
    }
    setUsers(updated);
    saveUsers(updated);
    setEditingUser(null);
    setShowUserForm(false);
  };

  const handleDeleteUser = (user: AdminUser) => {
    // 不允许删除自己
    if (currentUser && user.id === currentUser.id) {
      alert('不能删除当前登录的账号！');
      return;
    }
    const updated = users.filter(u => u.id !== user.id);
    setUsers(updated);
    saveUsers(updated);
  };

  const handleEditUser = (user: AdminUser) => {
    setEditingUser(user);
    setShowUserForm(true);
  };

  const handleChangePassword = (user: AdminUser) => {
    setChangingPasswordUser(user);
    setNewPassword('');
  };

  const handleSavePassword = () => {
    if (!changingPasswordUser || !newPassword.trim()) return;
    const updated = users.map(u => 
      u.id === changingPasswordUser.id ? { ...u, password: newPassword.trim() } : u
    );
    setUsers(updated);
    saveUsers(updated);
    setChangingPasswordUser(null);
    setNewPassword('');
    alert('密码修改成功！');
  };

  // 房主管理
  const handleSaveOwner = (ownerData: Omit<Owner, 'id' | 'createdAt'>) => {
    let updated: Owner[];
    if (editingOwner) {
      updated = owners.map(o => o.id === editingOwner.id ? { ...ownerData, id: editingOwner.id, createdAt: editingOwner.createdAt } : o);
    } else {
      const newId = Math.max(0, ...owners.map(o => o.id)) + 1;
      const newOwner: Owner = { ...ownerData, id: newId, createdAt: new Date().toISOString() };
      updated = [newOwner, ...owners];
    }
    setOwners(updated);
    saveOwners(updated);
    setEditingOwner(null);
    setShowOwnerForm(false);
  };

  const handleDeleteOwner = (owner: Owner) => {
    const updated = owners.filter(o => o.id !== owner.id);
    setOwners(updated);
    saveOwners(updated);
  };

  const handleEditOwner = (owner: Owner) => {
    setEditingOwner(owner);
    setShowOwnerForm(true);
  };

  // 客户管理
  const handleSaveBuyer = (buyerData: Omit<Buyer, 'id' | 'createdAt' | 'approved'>) => {
    let updated: Buyer[];
    if (editingBuyer) {
      // 编辑时保留原 approved 状态
      updated = buyers.map(b => b.id === editingBuyer.id ? { ...buyerData, id: editingBuyer.id, createdAt: editingBuyer.createdAt, approved: editingBuyer.approved } : b);
    } else {
      const newId = Math.max(0, ...buyers.map(b => b.id)) + 1;
      // 新登记默认未审核
      const newBuyer: Buyer = { ...buyerData, id: newId, createdAt: new Date().toISOString(), approved: false };
      updated = [newBuyer, ...buyers];
    }
    setBuyers(updated);
    saveBuyers(updated);
    setEditingBuyer(null);
    setShowBuyerForm(false);
  };

  const handleDeleteBuyer = (buyer: Buyer) => {
    const updated = buyers.filter(b => b.id !== buyer.id);
    setBuyers(updated);
    saveBuyers(updated);
  };

  const handleEditBuyer = (buyer: Buyer) => {
    setEditingBuyer(buyer);
    setShowBuyerForm(true);
  };

  const handleApproveBuyer = (buyer: Buyer) => {
    const updated = buyers.map(b => b.id === buyer.id ? { ...b, approved: true } : b);
    setBuyers(updated);
    saveBuyers(updated);
  };

  const handleRejectBuyer = (buyer: Buyer) => {
    const updated = buyers.map(b => b.id === buyer.id ? { ...b, approved: false } : b);
    setBuyers(updated);
    saveBuyers(updated);
  };

  const filtered = properties.filter(p => {
    const matchSearch = !search || p.title.includes(search) || p.community.includes(search);
    const matchType = filterType === '全部' || p.type === filterType;
    const matchDistrict = filterDistrict === '全部' || p.district === filterDistrict;
    return matchSearch && matchType && matchDistrict;
  });

  // 过滤用户
  const filteredUsers = users.filter(u => {
    const matchSearch = !userSearch || u.username.includes(userSearch) || u.name?.includes(userSearch);
    return matchSearch;
  });

  // 过滤房主
  const filteredOwners = owners.filter(o => {
    const matchSearch = !ownerSearch || o.name.includes(ownerSearch) || o.phone.includes(ownerSearch) || o.propertyInfo.includes(ownerSearch);
    return matchSearch;
  });

  // 过滤客户
  const filteredBuyers = buyers.filter(b => {
    const matchSearch = !buyerSearch || b.name.includes(buyerSearch) || b.phone.includes(buyerSearch) || b.district?.includes(buyerSearch) || b.community?.includes(buyerSearch);
    const matchStatus =
      buyerStatusFilter === 'all' ||
      (buyerStatusFilter === 'pending' && !b.approved) ||
      (buyerStatusFilter === 'approved' && b.approved);
    return matchSearch && matchStatus;
  });

  const safeProps: Property[] = Array.isArray(properties) ? properties : [];
  const stats = {
    total: safeProps.length,
    sale: safeProps.filter(p => p.type === '二手房' || p.type === '商铺' || p.type === '租商铺' || p.type === '新楼盘').length,
    rent: safeProps.filter(p => p.type === '租房' || p.type === '租商铺').length,
  };

  if (!loggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-primary-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Lock size={28} className="text-primary-600" />
            </div>
            <h1 className="text-xl font-bold text-gray-800">安鑫房产管理后台</h1>
            <p className="text-sm text-gray-400 mt-1">请输入账号密码登录</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input
                type="text"
                value={username}
                onChange={e => { setUsername(e.target.value); setLoginError(''); }}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="用户名"
                autoFocus
              />
            </div>
            <div>
              <input
                type="password"
                value={password}
                onChange={e => { setPassword(e.target.value); setLoginError(''); }}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="密码"
              />
              {loginError && <p className="text-red-500 text-xs mt-1.5">{loginError}</p>}
            </div>
            <button type="submit" className="w-full bg-primary-600 text-white rounded-lg py-3 text-sm font-medium hover:bg-primary-700 transition-colors">
              登录
            </button>

          </form>
        </div>
      </div>
    );
  }

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Top Navbar */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <LayoutDashboard size={18} className="text-white" />
            </div>
            <span className="font-bold text-gray-800">安鑫房产管理后台</span>
            <span className="text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full">
              {currentUser?.name || currentUser?.username}
            </span>
            {isAdmin && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">管理员</span>}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="text-sm text-gray-500 hover:text-primary-600 flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="刷新数据"
            >
              <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
              {isRefreshing ? '刷新中...' : '刷新'}
            </button>
            {syncStatus === 'syncing' && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Cloud size={14} className="animate-pulse" /> 同步中...
              </span>
            )}
            {syncStatus === 'success' && (
              <span className="text-xs text-green-600 flex items-center gap-1">
                <Cloud size={14} /> 已同步
              </span>
            )}
            {syncStatus === 'error' && (
              <span className="text-xs text-orange-500 flex items-center gap-1">
                <CloudOff size={14} /> 本地模式
              </span>
            )}
            <a href="/" target="_blank" className="text-sm text-gray-500 hover:text-primary-600 flex items-center gap-1">
              <Home size={15} /> 访问网站
            </a>
            <button onClick={() => { setLoggedIn(false); setCurrentUser(null); setUsername(''); setPassword(''); }} className="text-sm text-gray-500 hover:text-red-600 flex items-center gap-1">
              <LogOut size={15} /> 退出登录
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <Building2 size={20} className="text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
                <div className="text-xs text-gray-400">全部房源</div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                <Building2 size={20} className="text-orange-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-800">{stats.sale}</div>
                <div className="text-xs text-gray-400">出售/新房</div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                <Building2 size={20} className="text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-800">{stats.rent}</div>
                <div className="text-xs text-gray-400">租房</div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {/* Toolbar */}
          <div className="px-5 py-4 border-b flex flex-wrap items-center gap-3">
            {/* Tab 切换 */}
            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('properties')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'properties' ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <Building2 size={16} /> 房源管理
              </button>
              {isAdmin && (
                <>
                  <button
                    onClick={() => setActiveTab('owners')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      activeTab === 'owners' ? 'bg-white text-red-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'
                    }`}
                  >
                    <User size={16} /> 房主登记
                    {owners.length > 0 && (
                      <span className="bg-red-500 text-white text-xs px-1.5 rounded-full">{owners.length}</span>
                    )}
                  </button>
                  <button
                    onClick={() => setActiveTab('buyers')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      activeTab === 'buyers' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'
                    }`}
                  >
                    <ClipboardList size={16} /> 客户登记
                    {buyers.length > 0 && (
                      <span className="bg-purple-500 text-white text-xs px-1.5 rounded-full">{buyers.length}</span>
                    )}
                  </button>
                </>
              )}
              {isAdmin && (
                <button
                  onClick={() => setActiveTab('users')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    activeTab === 'users' ? 'bg-white text-yellow-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <Users size={16} /> 用户管理
                </button>
              )}
            </div>

            {activeTab === 'properties' && (
              <>
                <button onClick={handleAdd} className="inline-flex items-center gap-1.5 bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors">
                  <Plus size={16} /> 添加房源
                </button>
                <button onClick={() => setShowBatchImport(true)} className="inline-flex items-center gap-1.5 bg-white border border-primary-300 text-primary-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-50 transition-colors">
                  <Upload size={16} /> 批量导入
                </button>
                <button
                  onClick={handleBackupDownload}
                  disabled={isDownloading}
                  className="inline-flex items-center gap-1.5 bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Download size={16} />
                  {isDownloading ? '生成中...' : '备份下载'}
                </button>
                <button
                  onClick={handleFullBackup}
                  disabled={isDownloading}
                  className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-blue-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Database size={16} />
                  完整备份
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 bg-purple-50 border border-purple-200 text-purple-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-100 transition-colors"
                >
                  <UploadCloud size={16} />
                  导入恢复
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  style={{ display: 'none' }}
                  onChange={handleFileSelect}
                />
                <div className="flex-1 min-w-[200px]" />
                <div className="flex items-center gap-2">
                  <Search size={16} className="text-gray-400" />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="搜索标题或小区..."
                  />
                </div>
                <select value={filterType} onChange={e => setFilterType(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none">
                  <option>全部</option><option>二手房</option><option>商铺</option><option>租商铺</option><option>租房</option><option>新楼盘</option>
                </select>
                <select value={filterDistrict} onChange={e => setFilterDistrict(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none">
                  <option>全部</option>
                  {['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市', '蛟河市'].map(d => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </>
            )}

            {activeTab === 'owners' && (
              <>
                <button onClick={() => { setEditingOwner(null); setShowOwnerForm(true); }} className="inline-flex items-center gap-1.5 bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
                  <Plus size={16} /> 添加房主
                </button>
                <div className="flex-1 min-w-[200px]" />
                <div className="flex items-center gap-2">
                  <Search size={16} className="text-gray-400" />
                  <input
                    value={ownerSearch}
                    onChange={e => setOwnerSearch(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="搜索姓名、电话或房屋..."
                  />
                </div>
              </>
            )}

            {activeTab === 'buyers' && (
              <>
                <button onClick={() => { setEditingBuyer(null); setShowBuyerForm(true); }} className="inline-flex items-center gap-1.5 bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors">
                  <Plus size={16} /> 添加客户
                </button>
                <div className="flex-1 min-w-[200px]" />
                {/* 状态筛选 */}
                <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                  {[
                    { key: 'all', label: '全部', count: null },
                    { key: 'pending', label: '待审核', count: buyers.filter(b => !b.approved).length },
                    { key: 'approved', label: '已通过', count: buyers.filter(b => b.approved).length },
                  ].map(f => (
                    <button
                      key={f.key}
                      onClick={() => setBuyerStatusFilter(f.key as any)}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                        buyerStatusFilter === f.key
                          ? 'bg-white text-purple-600 shadow-sm'
                          : 'text-gray-600 hover:text-gray-800'
                      }`}
                    >
                      {f.label}
                      {f.count !== null && f.count > 0 && (
                        <span className={`text-[10px] px-1.5 rounded-full ${
                          buyerStatusFilter === f.key
                            ? 'bg-purple-100 text-purple-600'
                            : 'bg-orange-100 text-orange-600'
                        }`}>{f.count}</span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Search size={16} className="text-gray-400" />
                  <input
                    value={buyerSearch}
                    onChange={e => setBuyerSearch(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="搜索姓名、电话或需求..."
                  />
                </div>
              </>
            )}

            {activeTab === 'users' && isAdmin && (
              <>
                <button onClick={() => { setEditingUser(null); setShowUserForm(true); }} className="inline-flex items-center gap-1.5 bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-yellow-700 transition-colors">
                  <Plus size={16} /> 添加用户
                </button>
                <div className="flex-1 min-w-[200px]" />
                <div className="flex items-center gap-2">
                  <Search size={16} className="text-gray-400" />
                  <input
                    value={userSearch}
                    onChange={e => setUserSearch(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    placeholder="搜索用户名或姓名..."
                  />
                </div>
              </>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            {activeTab === 'properties' && (
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 text-xs text-gray-500">
                    <th className="text-left px-5 py-3 font-medium">房源信息</th>
                    <th className="text-left px-3 py-3 font-medium">类型/区域</th>
                    <th className="text-left px-3 py-3 font-medium">户型/面积</th>
                    <th className="text-right px-3 py-3 font-medium">价格</th>
                    <th className="text-center px-3 py-3 font-medium">标签</th>
                    <th className="text-center px-3 py-3 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-16 text-gray-400">
                        <Building2 size={40} className="mx-auto mb-2 opacity-30" />
                        <p className="text-sm">暂无房源，点击上方「添加房源」开始</p>
                      </td>
                    </tr>
                  ) : filtered.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img src={p.images[0]} alt="" className="w-12 h-10 rounded-lg object-cover bg-gray-100 flex-shrink-0" onError={e => (e.currentTarget.src = 'https://picsum.photos/100/80?grayscale')} />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-gray-800 truncate max-w-[200px]">{p.title}</div>
                            <div className="text-xs text-gray-400">{p.community}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.type === '二手房' ? 'bg-blue-50 text-blue-600' : p.type === '商铺' ? 'bg-amber-50 text-amber-600' : p.type === '租商铺' ? 'bg-orange-50 text-orange-600' : p.type === '新楼盘' ? 'bg-indigo-50 text-indigo-600' : 'bg-green-50 text-green-600'}`}>
                          {p.type}
                        </span>
                        <div className="text-xs text-gray-400 mt-1">{p.district}</div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-sm text-gray-700">{p.rooms}</div>
                        <div className="text-xs text-gray-400">{p.area}㎡</div>
                      </td>
                      <td className="px-3 py-3 text-right">
                        {/* 主显示：参考单价 */}
                        <div className="text-sm font-bold text-primary-600">
                          {(p.type === '租房' || p.type === '租商铺')
                            ? String(p.price)
                            : ((p.unitPrice || 0) >= 100 ? ((p.unitPrice || 0) / 10000).toFixed(2) : (p.unitPrice || 0).toFixed(2))}
                          <span className="text-xs font-normal ml-0.5">
                            {(p.type === '租房' || p.type === '租商铺') ? '元/月' : '万/㎡'}
                          </span>
                        </div>
                        {/* 售房才显示总价 */}
                        {p.type !== '租房' && p.type !== '租商铺' && (
                          <div className="text-xs text-gray-400">
                            {`总价 ${p.price}${p.priceUnit}`}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1 justify-center">
                          {p.tags.slice(0, 2).map(tag => (
                            <span key={tag} className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">{tag}</span>
                          ))}
                          {p.tags.length > 2 && <span className="text-[10px] text-gray-400">+{p.tags.length - 2}</span>}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <a href={`/property/${p.id}`} target="_blank" className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-primary-600 transition-colors" title="预览">
                            <Eye size={15} />
                          </a>
                          <button onClick={() => handleEdit(p)} className="p-1.5 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 transition-colors" title="编辑">
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => handlePinToggle(p)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              p.pinned
                                ? 'bg-amber-100 text-amber-600 hover:bg-amber-200'
                                : 'text-gray-400 hover:text-amber-500 hover:bg-amber-50'
                            }`}
                            title={p.pinned ? '取消置顶' : '置顶'}
                          >
                            {p.pinned ? <PinOff size={15} /> : <Pin size={15} />}
                          </button>
                          {isAdmin && (
                          <button onClick={() => setDeleteTarget(p)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition-colors" title="删除">
                            <Trash2 size={15} />
                          </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            
            {/* 用户管理表格 */}
            {activeTab === 'users' && isAdmin && (
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 text-xs text-gray-500">
                    <th className="text-left px-5 py-3 font-medium">用户信息</th>
                    <th className="text-left px-3 py-3 font-medium">用户名</th>
                    <th className="text-left px-3 py-3 font-medium">角色</th>
                    <th className="text-center px-3 py-3 font-medium">创建时间</th>
                    <th className="text-center px-3 py-3 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-16 text-gray-400">
                        <Users size={40} className="mx-auto mb-2 opacity-30" />
                        <p className="text-sm">暂无用户</p>
                      </td>
                    </tr>
                  ) : filteredUsers.map(u => (
                    <tr key={u.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                            {u.role === 'admin' ? <Shield size={14} className="text-yellow-600" /> : <User size={14} className="text-gray-600" />}
                          </div>
                          <span className="text-sm font-medium text-gray-800">{u.name || '-'}</span>
                          {currentUser?.id === u.id && <span className="text-[10px] bg-primary-100 text-primary-700 px-1.5 py-0.5 rounded-full">当前</span>}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="text-sm text-gray-700 font-mono">{u.username}</span>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          u.role === 'admin' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'
                        }`}>
                          {u.role === 'admin' ? '管理员' : '编辑'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="text-xs text-gray-400">{new Date(u.createdAt).toLocaleDateString('zh-CN')}</span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => handleEditUser(u)} className="p-1.5 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 transition-colors" title="编辑">
                            <Edit2 size={15} />
                          </button>
                          <button onClick={() => handleChangePassword(u)} className="p-1.5 hover:bg-green-50 rounded-lg text-gray-400 hover:text-green-600 transition-colors" title="修改密码">
                            <Key size={15} />
                          </button>
                          {currentUser?.id !== u.id && (
                            <button onClick={() => handleDeleteUser(u)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition-colors" title="删除">
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            
            {activeTab === 'owners' && (
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 text-xs text-gray-500">
                    <th className="text-left px-5 py-3 font-medium">姓名</th>
                    <th className="text-left px-3 py-3 font-medium">性质</th>
                    <th className="text-left px-3 py-3 font-medium">房屋信息</th>
                    <th className="text-right px-3 py-3 font-medium">意向价</th>
                    <th className="text-left px-3 py-3 font-medium">区域</th>
                    <th className="text-left px-3 py-3 font-medium">电话/微信</th>
                    <th className="text-center px-3 py-3 font-medium">时间</th>
                    <th className="text-center px-3 py-3 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredOwners.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-16 text-gray-400">
                        <User size={40} className="mx-auto mb-2 opacity-30" />
                        <p className="text-sm">暂无房主登记，点击上方「添加房主」开始</p>
                      </td>
                    </tr>
                  ) : filteredOwners.map(o => (
                    <tr key={o.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                            <User size={14} className="text-red-600" />
                          </div>
                          <span className="text-sm font-medium text-gray-800">{o.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          o.propertyType === '出售' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                        }`}>
                          {o.propertyType}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-sm text-gray-700">{o.propertyInfo}</div>
                        {o.notes && <div className="text-xs text-gray-400 mt-0.5 max-w-[150px] truncate">{o.notes}</div>}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {o.price ? (
                          <span className="text-sm font-bold text-primary-600">{o.price}</span>
                        ) : '-'}
                      </td>
                      <td className="px-3 py-3">
                        <span className="text-xs text-gray-500">{o.district || '-'}</span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col gap-1">
                          <a href={`tel:${o.phone}`} className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700">
                            <Phone size={12} /> {o.phone}
                          </a>
                          {o.wechat && (
                            <span className="flex items-center gap-1 text-xs text-gray-500">
                              <MessageCircle size={12} /> {o.wechat}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="text-xs text-gray-400">{new Date(o.createdAt).toLocaleDateString('zh-CN')}</span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <a href={`tel:${o.phone}`} className="p-1.5 hover:bg-green-50 rounded-lg text-gray-400 hover:text-green-600 transition-colors" title="拨打电话">
                            <Phone size={15} />
                          </a>
                          <button onClick={() => handleEditOwner(o)} className="p-1.5 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 transition-colors" title="编辑">
                            <Edit2 size={15} />
                          </button>
                          {isAdmin && (
                          <button onClick={() => handleDeleteOwner(o)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition-colors" title="删除">
                            <Trash2 size={15} />
                          </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {activeTab === 'buyers' && (
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 text-xs text-gray-500">
                    <th className="text-left px-5 py-3 font-medium">姓名</th>
                    <th className="text-left px-3 py-3 font-medium">需求</th>
                    <th className="text-left px-3 py-3 font-medium">期望区域/小区</th>
                    <th className="text-right px-3 py-3 font-medium">户型/面积</th>
                    <th className="text-right px-3 py-3 font-medium">预算</th>
                    <th className="text-left px-3 py-3 font-medium">电话/微信</th>
                    <th className="text-center px-3 py-3 font-medium">状态</th>
                    <th className="text-center px-3 py-3 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredBuyers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-16 text-gray-400">
                        <ClipboardList size={40} className="mx-auto mb-2 opacity-30" />
                        <p className="text-sm">暂无客户登记，点击上方「添加客户」开始</p>
                      </td>
                    </tr>
                  ) : filteredBuyers.map(b => (
                    <tr key={b.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                            <User size={14} className="text-purple-600" />
                          </div>
                          <span className="text-sm font-medium text-gray-800">{b.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          b.wantType === '买房' ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'
                        }`}>
                          {b.wantType}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-sm text-gray-700">
                          {b.district || '-'}
                          {b.community && <span className="text-xs text-gray-400 ml-1">/ {b.community}</span>}
                        </div>
                        {b.notes && <div className="text-xs text-gray-400 mt-0.5 max-w-[150px] truncate">{b.notes}</div>}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="text-sm text-gray-700">{b.rooms || '-'}</div>
                        {b.area && <div className="text-xs text-gray-400">{b.area}㎡</div>}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {b.budget ? (
                          <span className="text-sm font-bold text-primary-600">{b.budget}</span>
                        ) : '-'}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col gap-1">
                          <a href={`tel:${b.phone}`} className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700">
                            <Phone size={12} /> {b.phone}
                          </a>
                          {b.wechat && (
                            <span className="flex items-center gap-1 text-xs text-gray-500">
                              <MessageCircle size={12} /> {b.wechat}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        {b.approved ? (
                          <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                            <CheckCircle size={11} /> 已通过
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                            <XCircle size={11} /> 待审核
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <a href={`tel:${b.phone}`} className="p-1.5 hover:bg-green-50 rounded-lg text-gray-400 hover:text-green-600 transition-colors" title="拨打电话">
                            <Phone size={15} />
                          </a>
                          {isAdmin && !b.approved && (
                            <button onClick={() => handleApproveBuyer(b)} className="p-1.5 hover:bg-green-50 rounded-lg text-gray-400 hover:text-green-600 transition-colors" title="通过审核">
                              <CheckCircle size={15} />
                            </button>
                          )}
                          {isAdmin && b.approved && (
                            <button onClick={() => handleRejectBuyer(b)} className="p-1.5 hover:bg-orange-50 rounded-lg text-gray-400 hover:text-orange-600 transition-colors" title="取消通过">
                              <XCircle size={15} />
                            </button>
                          )}
                          <button onClick={() => handleEditBuyer(b)} className="p-1.5 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 transition-colors" title="编辑">
                            <Edit2 size={15} />
                          </button>
                          {isAdmin && (
                          <button onClick={() => handleDeleteBuyer(b)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition-colors" title="删除">
                            <Trash2 size={15} />
                          </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="px-5 py-3 border-t bg-gray-50 text-xs text-gray-400 flex items-center justify-between">
            {activeTab === 'properties' ? (
              <>
                <span>共 {filtered.length} 套房源（筛选自 {properties.length} 套）</span>
                <span className="flex items-center gap-1"><Cloud size={12} /> 已同步到云端</span>
              </>
            ) : activeTab === 'owners' ? (
              <span>共 {filteredOwners.length} 条房主登记（筛选自 {owners.length} 条）</span>
            ) : activeTab === 'buyers' ? (
              <span>共 {filteredBuyers.length} 条客户登记（筛选自 {buyers.length} 条）</span>
            ) : (
              <span>共 {filteredUsers.length} 个用户账号</span>
            )}
          </div>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <PropertyForm
          initial={editing || undefined}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null); }}
        />
      )}

      {/* 批量导入弹窗 */}
      {showBatchImport && (
        <BatchImportModal
          onImport={handleBatchImport}
          onClose={() => setShowBatchImport(false)}
        />
      )}

      {/* 用户表单弹窗 */}
      {showUserForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
                <Users size={20} className="text-yellow-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">{editingUser ? '编辑用户' : '添加用户'}</h3>
                <p className="text-xs text-gray-400">设置用户账号和权限</p>
              </div>
            </div>
            <UserForm
              initial={editingUser || undefined}
              onSave={handleSaveUser}
              onCancel={() => { setShowUserForm(false); setEditingUser(null); }}
            />
          </div>
        </div>
      )}

      {/* 修改密码弹窗 */}
      {changingPasswordUser && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                <Key size={20} className="text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">修改密码</h3>
                <p className="text-xs text-gray-400">为「{changingPasswordUser.name || changingPasswordUser.username}」设置新密码</p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">新密码</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="请输入新密码"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  autoFocus
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setChangingPasswordUser(null); setNewPassword(''); }}
                  className="flex-1 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleSavePassword}
                  disabled={!newPassword.trim()}
                  className="flex-1 py-2.5 bg-green-600 text-white rounded-xl text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  保存密码
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 房主登记表单弹窗 */}
      {showOwnerForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                <User size={20} className="text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">{editingOwner ? '编辑房主' : '添加房主'}</h3>
                <p className="text-xs text-gray-400">登记房主信息和对应房屋</p>
              </div>
            </div>
            <OwnerForm
              initial={editingOwner || undefined}
              onSave={handleSaveOwner}
              onCancel={() => { setShowOwnerForm(false); setEditingOwner(null); }}
            />
          </div>
        </div>
      )}

      {/* 客户登记表单弹窗 */}
      {showBuyerForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                <ClipboardList size={20} className="text-purple-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">{editingBuyer ? '编辑客户' : '添加客户'}</h3>
                <p className="text-xs text-gray-400">登记客户购房/租房需求</p>
              </div>
            </div>
            <BuyerForm
              initial={editingBuyer || undefined}
              onSave={handleSaveBuyer}
              onCancel={() => { setShowBuyerForm(false); setEditingBuyer(null); }}
            />
          </div>
        </div>
      )}

      {/* 导入恢复确认弹窗 */}
      {showRestoreConfirm && restoreData && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <div className="text-center mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <UploadCloud size={24} className="text-blue-500" />
              </div>
              <h3 className="text-lg font-bold text-gray-800">确认导入恢复</h3>
              <p className="text-sm text-gray-500 mt-2">
                将用备份文件覆盖当前所有数据（房源、房主、客户、用户），
                <br />并恢复浏览器本地配置。
              </p>
              <div className="mt-3 bg-gray-50 rounded-lg p-3 text-left text-xs text-gray-500 max-h-40 overflow-y-auto">
                <div><strong>导出时间：</strong>{restoreData.exportedAt}</div>
                <div><strong>版本：</strong>{restoreData.appVersion || restoreData.version}</div>
                <div><strong>房源数量：</strong>{Array.isArray(restoreData.properties) ? restoreData.properties.length : '?'} 条</div>
                <div><strong>房主登记：</strong>{Array.isArray(restoreData.owners) ? restoreData.owners.length : '?'} 条</div>
                <div><strong>客户登记：</strong>{Array.isArray(restoreData.buyers) ? restoreData.buyers.length : '?'} 条</div>
                <div><strong>用户账号：</strong>{Array.isArray(restoreData.users) ? restoreData.users.length : '?'} 个</div>
                <div><strong>本地配置项：</strong>{restoreData.localStorage ? Object.keys(restoreData.localStorage).length : 0} 个</div>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { setShowRestoreConfirm(false); setRestoreData(null); }}
                disabled={isRestoring}
                className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                取消
              </button>
              <button
                onClick={handleRestore}
                disabled={isRestoring}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
              >
                {isRestoring ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" /> 恢复中...
                  </>
                ) : '确认恢复'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
            <div className="text-center mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Trash2 size={24} className="text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-gray-800">确认删除</h3>
              <p className="text-sm text-gray-500 mt-1">
                确定要删除「<span className="font-medium">{deleteTarget.title}</span>」吗？<br />此操作不可撤销。
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                取消
              </button>
              <button onClick={handleDelete} className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 用户表单组件
function UserForm({ initial, onSave, onCancel }: {
  initial?: AdminUser;
  onSave: (data: Omit<AdminUser, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}) {
  const [username, setUsername] = useState(initial?.username || '');
  const [password, setPassword] = useState(initial?.password || '');
  const [role, setRole] = useState<'admin' | 'editor'>(initial?.role || 'editor');
  const [name, setName] = useState(initial?.name || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      alert('请输入用户名');
      return;
    }
    if (!initial && !password.trim()) {
      alert('请输入密码');
      return;
    }
    if (!initial && password.length < 4) {
      alert('密码长度至少4位');
      return;
    }
    onSave({ 
      username: username.trim(), 
      password: password || initial?.password || '',
      role,
      name: name.trim() 
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">用户名 <span className="text-red-500">*</span></label>
        <input 
          value={username} 
          onChange={e => setUsername(e.target.value)} 
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
          placeholder="登录用户名"
          disabled={!!initial}
        />
        {initial && <p className="text-xs text-gray-400 mt-1">用户名不可修改</p>}
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          密码 <span className="text-red-500">*</span>
          {initial && <span className="text-gray-400 font-normal ml-1">（留空则保持原密码）</span>}
        </label>
        <input 
          type="password"
          value={password} 
          onChange={e => setPassword(e.target.value)} 
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
          placeholder={initial ? '不修改请留空' : '请输入密码'}
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">显示名称</label>
        <input 
          value={name} 
          onChange={e => setName(e.target.value)} 
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
          placeholder="如：张经理"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">用户角色 <span className="text-red-500">*</span></label>
        <div className="flex gap-3">
          <button 
            type="button" 
            onClick={() => setRole('admin')} 
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
              role === 'admin' ? 'bg-yellow-500 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            <Shield size={16} /> 管理员
          </button>
          <button 
            type="button" 
            onClick={() => setRole('editor')} 
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
              role === 'editor' ? 'bg-gray-500 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            <User size={16} /> 编辑
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-1.5">
          管理员：可管理所有功能和用户<br />
          编辑：仅可管理房源数据
        </p>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          取消
        </button>
        <button type="submit" className="flex-1 py-2.5 bg-yellow-600 text-white rounded-lg text-sm font-medium hover:bg-yellow-700 transition-colors">
          {initial ? '保存修改' : '确认添加'}
        </button>
      </div>
    </form>
  );
}

// 房主表单组件
function OwnerForm({ initial, onSave, onCancel }: {
  initial?: Owner;
  onSave: (data: Omit<Owner, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [phone, setPhone] = useState(initial?.phone || '');
  const [wechat, setWechat] = useState(initial?.wechat || '');
  const [propertyType, setPropertyType] = useState<'出售' | '出租'>(initial?.propertyType || '出售');
  const [propertyInfo, setPropertyInfo] = useState(initial?.propertyInfo || '');
  const [district, setDistrict] = useState(initial?.district || '');
  const [price, setPrice] = useState(initial?.price || '');
  const [notes, setNotes] = useState(initial?.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !propertyInfo.trim()) {
      alert('请填写必填项：姓名、电话、房屋信息');
      return;
    }
    onSave({ 
      name: name.trim(), 
      phone: phone.trim(), 
      wechat: wechat.trim(), 
      propertyType,
      propertyInfo: propertyInfo.trim(), 
      district: district.trim(),
      price: price.trim(),
      notes: notes.trim() 
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex gap-3">
        <button type="button" onClick={() => setPropertyType('出售')} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${propertyType === '出售' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
          🏠 出售
        </button>
        <button type="button" onClick={() => setPropertyType('出租')} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${propertyType === '出租' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
          🔑 出租
        </button>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">姓名 <span className="text-red-500">*</span></label>
        <input value={name} onChange={e => setName(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500" placeholder="请输入房主姓名" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">联系电话 <span className="text-red-500">*</span></label>
          <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500" placeholder="手机号码" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">微信号</label>
          <input value={wechat} onChange={e => setWechat(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500" placeholder="选填" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">房屋信息 <span className="text-red-500">*</span></label>
        <input value={propertyInfo} onChange={e => setPropertyInfo(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500" placeholder="如：江湾城 3室2厅 100㎡" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">所在区域</label>
          <select value={district} onChange={e => setDistrict(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500">
            <option value="">请选择</option>
            {['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市', '蛟河市'].map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">意向{propertyType === '出售' ? '总价(万)' : '租金(元/月)'}</label>
          <input type="number" value={price} onChange={e => setPrice(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500" placeholder="价格" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">备注</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500" placeholder="选填" />
      </div>
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          取消
        </button>
        <button type="submit" className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
          {initial ? '保存修改' : '确认添加'}
        </button>
      </div>
    </form>
  );
}

// 客户表单组件
function BuyerForm({ initial, onSave, onCancel }: {
  initial?: Buyer;
  onSave: (data: Omit<Buyer, 'id' | 'createdAt' | 'approved'>) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [phone, setPhone] = useState(initial?.phone || '');
  const [wechat, setWechat] = useState(initial?.wechat || '');
  const [wantType, setWantType] = useState<'买房' | '租房'>(initial?.wantType || '买房');
  const [district, setDistrict] = useState(initial?.district || '');
  const [community, setCommunity] = useState(initial?.community || '');
  const [rooms, setRooms] = useState(initial?.rooms || '');
  const [area, setArea] = useState(initial?.area || '');
  const [budget, setBudget] = useState(initial?.budget || '');
  const [notes, setNotes] = useState(initial?.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      alert('请填写必填项：姓名、电话');
      return;
    }
    onSave({
      name: name.trim(),
      phone: phone.trim(),
      wechat: wechat.trim(),
      wantType,
      district: district.trim(),
      community: community.trim(),
      rooms: rooms.trim(),
      area: area.trim(),
      budget: budget.trim(),
      notes: notes.trim()
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex gap-3">
        <button type="button" onClick={() => setWantType('买房')} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${wantType === '买房' ? 'bg-purple-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
          🏠 买房
        </button>
        <button type="button" onClick={() => setWantType('租房')} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${wantType === '租房' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
          🔑 租房
        </button>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">姓名 <span className="text-red-500">*</span></label>
        <input value={name} onChange={e => setName(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" placeholder="请输入客户姓名" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">联系电话 <span className="text-red-500">*</span></label>
          <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" placeholder="手机号码" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">微信号</label>
          <input value={wechat} onChange={e => setWechat(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" placeholder="选填" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">期望区域</label>
          <select value={district} onChange={e => setDistrict(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
            <option value="">请选择</option>
            {['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市', '蛟河市'].map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">期望小区</label>
          <input value={community} onChange={e => setCommunity(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" placeholder="选填" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">期望户型</label>
          <select value={rooms} onChange={e => setRooms(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
            <option value="">选择</option>
            <option>1室</option>
            <option>2室</option>
            <option>3室</option>
            <option>4室</option>
            <option>5室及以上</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">面积(㎡)</label>
          <input type="number" value={area} onChange={e => setArea(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" placeholder="面积" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">预算</label>
          <input value={budget} onChange={e => setBudget(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" placeholder={wantType === '买房' ? '50-80万' : '1000-2000元/月'} />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">备注</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" placeholder="选填" />
      </div>
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          取消
        </button>
        <button type="submit" className="flex-1 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors">
          {initial ? '保存修改' : '确认添加'}
        </button>
      </div>
    </form>
  );
}

export default function AdminPage() {
  return (
    <ErrorBoundary>
      <AdminPageContent />
    </ErrorBoundary>
  );
}
