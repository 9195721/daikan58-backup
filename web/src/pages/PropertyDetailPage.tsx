import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Heart, Share2, Phone, MessageCircle, MapPin,
  Home, Ruler, Calendar, Layers, Compass, Paintbrush2,
  Eye, ChevronLeft, ChevronRight, BadgeCheck, Star, CheckCircle, User
} from 'lucide-react';
import { agents } from '../data/mockData';
import { usePropertySync } from '../hooks/usePropertySync';
import MapComponent from '../components/MapComponent';

export default function PropertyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);
  const [imgIndex, setImgIndex] = useState(0);
  const [showContact, setShowContact] = useState(false);

  // 使用同步钩子，自动监听数据变化
  const { properties, loading } = usePropertySync();
  const property = properties.find((p) => p.id === Number(id));
  // 如果房源有自定义经纪人信息，使用自定义的；否则使用系统默认
  const defaultAgent = agents[Number(id) % agents.length];
  const agent = {
    name: property?.agentName || defaultAgent.name,
    avatar: property?.agentAvatar || defaultAgent.avatar,
    phone: property?.agentPhone || defaultAgent.phone,
    title: property?.agentName ? '专属经纪人' : defaultAgent.title,
    company: property?.agentName ? '个人代理' : defaultAgent.company,
    rating: property?.agentName ? 5.0 : defaultAgent.rating,
    dealCount: property?.agentName ? 0 : defaultAgent.dealCount,
  };

  if (!property) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-gray-400">
        <div className="text-5xl mb-4">🏠</div>
        <p className="text-lg">房源不存在</p>
        <button onClick={() => navigate(-1)} className="mt-4 btn-primary">返回</button>
      </div>
    );
  }

  const isRent = property.type === '租房' || property.type === '租商铺';
  // 单位Price：>=100 视为元/㎡需转换，<100 视为万/㎡直接显示
  const displayUnitPrice = !isRent
    ? (property.unitPrice >= 100 ? (property.unitPrice / 10000).toFixed(2) : property.unitPrice.toFixed(2))
    : String(property.price);
  const prevImg = () => setImgIndex((i) => (i - 1 + property.images.length) % property.images.length);
  const nextImg = () => setImgIndex((i) => (i + 1) % property.images.length);

  const infoItems = [
    { icon: Home, label: '户型', value: property.rooms },
    { icon: Ruler, label: '建筑面积', value: `${property.area}㎡` },
    { icon: Layers, label: '楼层', value: `${property.floor}楼层 / 共${property.totalFloor}层` },
    { icon: Calendar, label: '建筑年代', value: `${property.yearBuilt}年` },
    { icon: Compass, label: '朝向', value: property.orientation },
    { icon: Paintbrush2, label: '装修情况', value: property.decoration },
    { icon: Layers, label: '楼栋类型', value: property.buildingType },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 hover:text-primary-600 transition-colors">
          <ArrowLeft size={16} />
          返回列表
        </button>
        <span>/</span>
        <span>{property.type}</span>
        <span>/</span>
        <span className="text-gray-600 truncate max-w-xs">{property.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Main Content */}
        <div className="lg:col-span-2 space-y-4">
          {/* Image Carousel */}
          <div className="relative bg-black rounded-xl overflow-hidden aspect-[16/9]">
            <img
              src={property.images[imgIndex]}
              alt={property.title}
              className="w-full h-full object-cover"
            />
            {property.images.length > 1 && (
              <>
                <button
                  onClick={prevImg}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={nextImg}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors"
                >
                  <ChevronRight size={20} />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {property.images.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setImgIndex(i)}
                      className={`w-2 h-2 rounded-full transition-all ${i === imgIndex ? 'bg-white w-4' : 'bg-white/50'}`}
                    />
                  ))}
                </div>
              </>
            )}
            {/* Thumbnail strip */}
            <div className="absolute bottom-3 right-3 flex gap-1.5">
              {property.images.slice(0, 3).map((img, i) => (
                <button
                  key={i}
                  onClick={() => setImgIndex(i)}
                  className={`w-12 h-9 rounded overflow-hidden border-2 transition-all ${i === imgIndex ? 'border-white' : 'border-transparent opacity-70'}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            {/* VR Badge */}
            {property.tags.includes('VR看房') && (
              <span className="absolute top-3 left-3 flex items-center gap-1 bg-black/60 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
                <Eye size={12} />
                VR看房
              </span>
            )}
          </div>

          {/* Title + Actions */}
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`tag text-xs ${property.type === '二手房' ? 'bg-blue-100 text-blue-700' : property.type === '新房' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}`}>
                    {property.type}
                  </span>
                  {property.tags.map((t) => (
                    <span key={t} className="tag text-xs bg-gray-100 text-gray-600">{t}</span>
                  ))}
                </div>
                <h1 className="text-xl font-bold text-gray-900 leading-tight">{property.title}</h1>
                <div className="flex items-center gap-1.5 mt-2 text-sm text-gray-400">
                  <MapPin size={14} />
                  <span>{property.community} · {property.district}区</span>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => setLiked(!liked)}
                  className={`p-2.5 rounded-lg border transition-all ${liked ? 'bg-red-50 border-red-200 text-red-500' : 'border-gray-200 text-gray-400 hover:border-red-200'}`}
                >
                  <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
                </button>
                <button className="p-2.5 rounded-lg border border-gray-200 text-gray-400 hover:border-gray-300 transition-all">
                  <Share2 size={18} />
                </button>
              </div>
            </div>

            {/* Price — 左侧参考单价（大），右侧总价（小） */}
            <div className="mt-4 p-4 bg-red-50 rounded-xl">
              {/* 第一行：参考单价（主显示） */}
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-red-500">
                  {displayUnitPrice}
                </span>
                <span className="text-red-400 text-lg">
                  {isRent ? '元/月' : '万/㎡'}
                </span>
              </div>
              {/* 第二行：总价（次要显示，靠右） */}
              {!isRent && (
                <div className="flex items-center justify-end gap-2 mt-1">
                  <span className="text-sm text-gray-400">总价</span>
                  <span className="text-gray-600 font-semibold">{property.price} {property.priceUnit}</span>
                </div>
              )}

            </div>
          </div>

          {/* Property Info */}
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <h2 className="font-bold text-gray-800 mb-4 text-base">房源基本信息</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {infoItems.map((item) => (
                <div key={item.label} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center shrink-0">
                    <item.icon size={15} className="text-primary-600" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-400">{item.label}</div>
                    <div className="text-sm font-medium text-gray-800">{item.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <h2 className="font-bold text-gray-800 mb-3 text-base">房源描述</h2>
            <p className="text-sm text-gray-600 leading-relaxed">{property.desc}</p>
          </div>

          {/* Map */}
          <MapComponent community={property.community} district={property.district} />

          {/* 房源登记时间 */}
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <h2 className="font-bold text-gray-800 mb-3 text-base">房源登记时间</h2>
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <span className="text-2xl">📅</span>
              <div>
                <div className="text-sm font-medium text-gray-700">
                  {property.createdAt || '未知'}
                </div>
                <div className="text-xs text-gray-400 mt-0.5">
                  信息登记时间
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Agent + Contact */}
        <div className="space-y-4">
          {/* Price Card (mobile) */}
          <div className="lg:hidden bg-white rounded-xl p-4 shadow-sm">
            <div className="text-3xl font-bold text-red-500 mb-1">
              {displayUnitPrice}
              <span className="text-lg font-normal text-red-400">
                {isRent ? '元/月' : '万/㎡'}
              </span>
            </div>
          </div>

          {/* Agent Card */}
          <div className="bg-white rounded-xl p-5 shadow-sm sticky top-20">
            <h3 className="font-bold text-gray-800 mb-4">负责经纪人</h3>
            <div className="flex items-center gap-3 mb-4">
              <div className="relative">
                {agent.avatar ? (
                  <img src={agent.avatar} alt={agent.name} className="w-14 h-14 rounded-full bg-gray-100 object-cover" />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-primary-100 flex items-center justify-center">
                    <User size={24} className="text-primary-600" />
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 bg-primary-600 rounded-full p-0.5">
                  <BadgeCheck size={13} className="text-white" />
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-800">{agent.name}</span>
                  <span className="text-xs px-1.5 py-0.5 bg-yellow-100 text-yellow-700 rounded-full">{agent.title}</span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{agent.company}</p>
                {!property?.agentName && (
                  <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                    <Star size={11} className="text-yellow-400 fill-yellow-400" />
                    <span>{agent.rating}</span>
                    <span className="text-gray-300">|</span>
                    <span>成交{agent.dealCount}套</span>
                  </div>
                )}
              </div>
            </div>

            {/* Contact Buttons */}
            <div className="flex flex-col gap-2 mb-4">
              <a
                href={`tel:${agent.phone}`}
                className="flex items-center justify-center gap-2 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-semibold transition-colors"
              >
                <Phone size={18} />
                拨打电话 {agent.phone}
              </a>
              <button className="flex items-center justify-center gap-2 py-3 border-2 border-primary-600 text-primary-600 hover:bg-primary-50 rounded-xl font-semibold transition-colors">
                <MessageCircle size={18} />
                在线咨询
              </button>
            </div>

            {/* Schedule Visit */}
            <button
              onClick={() => setShowContact(!showContact)}
              className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors"
            >
              预约看房
            </button>

            {showContact && (
              <div className="mt-4 p-4 bg-primary-50 rounded-xl border border-primary-100">
                <p className="text-sm text-primary-700 font-medium mb-3">预约看房</p>
                <input type="text" placeholder="您的姓名" className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg mb-2 focus:outline-none focus:border-primary-400" />
                <input type="tel" placeholder="手机号码" className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg mb-2 focus:outline-none focus:border-primary-400" />
                <button className="w-full py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700">
                  提交预约
                </button>
              </div>
            )}

            {/* Trust Badges */}
            <div className="mt-4 space-y-2">
              {['实名认证经纪人', '服务满意度 98%', '48小时内响应保证'].map((text) => (
                <div key={text} className="flex items-center gap-2 text-xs text-gray-500">
                  <CheckCircle size={13} className="text-green-500 shrink-0" />
                  {text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
