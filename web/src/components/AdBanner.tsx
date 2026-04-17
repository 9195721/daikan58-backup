import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, ArrowRight, Star, Users, Building2 } from 'lucide-react';

interface AdBannerProps {
  variant?: 'hero' | 'inline';
}

export default function AdBanner({ variant = 'inline' }: AdBannerProps) {
  const navigate = useNavigate();
  const bannerRef = useRef<HTMLDivElement>(null);

  // 悬浮粒子动画
  useEffect(() => {
    const el = bannerRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
      const y = ((e.clientY - rect.top) / rect.height - 0.5) * 20;
      el.style.setProperty('--mx', `${x}px`);
      el.style.setProperty('--my', `${y}px`);
    };
    el.addEventListener('mousemove', onMove);
    return () => el.removeEventListener('mousemove', onMove);
  }, []);

  return (
    <div
      ref={bannerRef}
      className="relative overflow-hidden rounded-2xl"
      style={{
        background: 'linear-gradient(135deg, #1e3a5f 0%, #0d4f8c 40%, #0a6b9e 60%, #d4a853 100%)',
        minHeight: variant === 'hero' ? '200px' : '180px',
        transform: 'translate(var(--mx, 0), var(--my, 0))',
        transition: 'transform 0.3s ease',
      }}
    >
      {/* 背景装饰层 */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-4 right-8 w-32 h-32 rounded-full bg-white/20 blur-2xl" />
        <div className="absolute bottom-4 left-12 w-24 h-24 rounded-full bg-amber-400/20 blur-xl" />
      </div>

      {/* 浮动图标装饰 */}
      <div className="absolute top-6 right-16 opacity-20 animate-float-slow">
        <Building2 size={60} className="text-white" />
      </div>
      <div className="absolute bottom-8 right-32 opacity-15 animate-float-med">
        <Building2 size={36} className="text-white" />
      </div>
      <div className="absolute top-12 left-1/4 opacity-10 animate-float-fast">
        <Building2 size={28} className="text-white" />
      </div>

      {/* 主内容 */}
      <div className="relative z-10 flex items-center px-8 py-6 gap-8">
        {/* 左侧：品牌标识区 */}
        <div className="shrink-0 flex flex-col items-center gap-2">
          <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30 shadow-lg">
            <div className="text-center">
              <div className="text-2xl font-black text-white leading-none">58</div>
              <div className="text-xs font-bold text-amber-300 tracking-widest mt-0.5">带看</div>
            </div>
          </div>
          <div className="flex items-center gap-1 text-white/70 text-xs">
            <Star size={10} className="text-amber-400 fill-amber-400" />
            <Star size={10} className="text-amber-400 fill-amber-400" />
            <Star size={10} className="text-amber-400 fill-amber-400" />
            <Star size={10} className="text-amber-400 fill-amber-400" />
            <Star size={10} className="text-amber-400 fill-amber-400" />
            <span className="ml-1">值得信赖</span>
          </div>
        </div>

        {/* 中间：核心信息 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-white font-black text-2xl tracking-tight">
              58带看 · 吉林站
            </h3>
            <span className="px-2 py-0.5 bg-amber-400 text-gray-900 text-xs font-bold rounded-full">
              官方认证
            </span>
          </div>
          <p className="text-white/80 text-sm leading-relaxed mb-3">
            汇聚吉林市真实房源，二手房 · 租房 · 新房 · 商铺全覆盖<br/>
            经纪人全程陪同看房，0费用咨询，让买房租房更安心
          </p>

          {/* 数据亮点 */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-1.5">
              <Users size={14} className="text-amber-400" />
              <span className="text-white/90 text-sm font-medium">5000+ 真实用户</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Building2 size={14} className="text-amber-400" />
              <span className="text-white/90 text-sm font-medium">覆盖吉林6大区域</span>
            </div>
          </div>
        </div>

        {/* 右侧：CTA */}
        <div className="shrink-0 flex flex-col items-center gap-3">
          <button
            onClick={() => navigate('/list')}
            className="flex items-center gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-gray-900 font-bold px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5 active:translate-y-0"
          >
            <span>立即找房</span>
            <ArrowRight size={16} />
          </button>
          <a
            href="tel:13800000000"
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/30 text-white px-5 py-2.5 rounded-xl transition-all text-sm"
          >
            <Phone size={14} />
            <span>电话咨询</span>
          </a>
        </div>
      </div>

      {/* 底部金色渐变条 */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-60" />
    </div>
  );
}
