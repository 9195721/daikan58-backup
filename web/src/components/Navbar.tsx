import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Menu, X, Home, Building2, Key, User, Phone, ChevronDown, Settings, Upload, BarChart3 } from 'lucide-react';

const navLinks = [
  { label: '二手房', path: '/list?type=二手房', icon: Home },
  { label: '新房', path: '/list?type=新房', icon: Building2 },
  { label: '租房', path: '/list?type=租房', icon: Key },
  { label: '找经纪人', path: '/agents', icon: User },
  { label: '房价地图', path: '/pricemap', icon: BarChart3 },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';

  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchVal.trim()) {
      navigate(`/list?q=${encodeURIComponent(searchVal)}`);
    }
  };

  return (
    <header className={`sticky top-0 z-50 ${isHome ? 'bg-white/95 backdrop-blur' : 'bg-white'} border-b border-gray-100 shadow-sm`}>
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center h-16 gap-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <Home size={18} className="text-white" />
            </div>
            <span className="text-xl font-bold text-primary-600">安鑫看房吉林</span>
          </Link>

          {/* City Selector */}
          <button className="hidden md:flex items-center gap-1 text-gray-700 hover:text-primary-600 shrink-0 font-medium text-sm">
            吉林市
            <ChevronDown size={14} />
          </button>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname.includes(link.path.split('?')[0])
                    ? 'text-primary-600 bg-primary-50'
                    : 'text-gray-600 hover:text-primary-600 hover:bg-gray-50'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Search Bar (hidden on home page) */}
          {!isHome && (
            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="搜索小区、地址、楼盘..."
                  value={searchVal}
                  onChange={(e) => setSearchVal(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-primary-400 bg-gray-50"
                />
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
              <button type="submit" className="ml-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700">
                搜索
              </button>
            </form>
          )}

          {/* Right Actions */}
          <div className="ml-auto flex items-center gap-3">
            <a href="tel:18686321666" className="hidden md:flex items-center gap-1.5 text-sm text-gray-600 hover:text-primary-600">
              <Phone size={15} />
              <span>18686321666</span>
            </a>
            <a href="/admin" target="_blank" className="hidden md:flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary-600 border border-gray-200 rounded-full px-4 py-1.5">
              <Settings size={14} /> 管理
            </a>
            <button
              className="md:hidden p-2 text-gray-600"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* 日期时间横幅 */}
      <div className="bg-gradient-to-r from-red-600 via-red-500 to-orange-500 text-white py-2 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-end gap-4">
          <span className="text-xs opacity-80">{`${now.getFullYear()}年${String(now.getMonth() + 1).padStart(2, '0')}月${String(now.getDate()).padStart(2, '0')}日`}</span>
          <span className="text-2xl font-bold font-mono tracking-widest animate-pulse">{`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`}</span>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className="flex items-center gap-3 py-3 text-gray-700 hover:text-primary-600 border-b border-gray-50 last:border-0"
              onClick={() => setMenuOpen(false)}
            >
              <link.icon size={18} />
              {link.label}
            </Link>
          ))}
          <form onSubmit={handleSearch} className="mt-3 flex gap-2">
            <input
              type="text"
              placeholder="搜索小区或楼盘..."
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none"
            />
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm">
              搜索
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
