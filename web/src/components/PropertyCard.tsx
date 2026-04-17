import { useNavigate } from 'react-router-dom';
import { Heart, Eye, MapPin } from 'lucide-react';
import { useState } from 'react';
import type { Property } from '../data/mockData';

interface Props {
  property: Property;
}

export default function PropertyCard({ property }: Props) {
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLiked(!liked);
  };

  const typeColor: Record<string, string> = {
    '二手房': 'bg-blue-100 text-blue-700',
    '新房': 'bg-orange-100 text-orange-700',
    '租房': 'bg-green-100 text-green-700',
    '新楼盘': 'bg-purple-100 text-purple-700',
  };

  const isRent = property.type === '租房' || property.type === '租商铺';
  const isNewBuilding = property.type === '新楼盘';

  // 租房价：直接显示月租金（price），不再除以任何数
  // 售房价：unitPrice >= 100 → 万/㎡，否则直接显示
  // 新楼盘：显示均价（unitPrice 为 元/㎡）
  const displayUnitPrice = isRent
    ? String(property.price)
    : isNewBuilding
    ? (property.unitPrice > 0 ? property.unitPrice.toFixed(0) : '待定')
    : (property.unitPrice >= 100 ? (property.unitPrice / 10000).toFixed(2) : property.unitPrice.toFixed(2));

  return (
    <div
      className="card group"
      onClick={() => navigate(`/property/${property.id}`)}
    >
      {/* Image */}
      <div className="relative overflow-hidden h-48">
        <img
          src={property.images[0]}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {/* Type Badge */}
        <span className={`absolute top-2 left-2 tag ${typeColor[property.type]}`}>
          {property.type}
        </span>
        {/* Like Button */}
        <button
          onClick={handleLike}
          className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-sm transition-all ${
            liked ? 'bg-red-500/90 text-white' : 'bg-black/30 text-white hover:bg-black/50'
          }`}
        >
          <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
        </button>
        {/* VR Tag */}
        {property.tags.includes('VR看房') && (
          <span className="absolute bottom-2 right-2 tag bg-black/60 text-white text-xs flex items-center gap-1">
            <Eye size={10} />
            VR看房
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-3">
        <h3 className="text-sm font-medium text-gray-800 leading-tight line-clamp-2 mb-2 group-hover:text-primary-600">
          {property.title}
        </h3>

        {/* Price */}
        <div className="flex items-baseline gap-1 mb-2">
          <span className="text-2xl font-bold price-red leading-tight">
            {displayUnitPrice}
          </span>
          <span className="text-sm text-red-400 ml-0.5">
            {isRent ? '元/月' : isNewBuilding ? '元/㎡' : '万/㎡'}
          </span>
          {!isRent && !isNewBuilding && (
            <span className="ml-auto text-xs text-gray-400">
              总价 {property.price}{property.priceUnit}
            </span>
          )}
          {isNewBuilding && property.price > 0 && (
            <span className="ml-auto text-xs text-gray-400">
              总价 {property.price}万
            </span>
          )}
        </div>

        {/* Details */}
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-2 flex-wrap">
          {isNewBuilding ? (
            <>
              <span>{property.area}㎡</span>
              <span className="text-gray-300">|</span>
              <span>{property.yearBuilt}年建</span>
              {property.buildingType && property.buildingType !== '待定' && (
                <>
                  <span className="text-gray-300">|</span>
                  <span>{property.buildingType}</span>
                </>
              )}
            </>
          ) : (
            <>
              <span>{property.rooms}</span>
              <span className="text-gray-300">|</span>
              <span>{property.area}㎡</span>
              <span className="text-gray-300">|</span>
              <span>{property.floor}楼层</span>
              <span className="text-gray-300">|</span>
              <span>{property.yearBuilt}年建</span>
              <span className="text-gray-300">|</span>
              <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs font-medium ${
                property.buildingType === '电梯房'
                  ? 'bg-blue-50 text-blue-600'
                  : 'bg-amber-50 text-amber-600'
              }`}>
                {property.buildingType === '电梯房' ? (
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <rect x="3" y="3" width="18" height="18" rx="2"/>
                    <path d="M9 8l3-3 3 3M9 16l3 3 3-3"/>
                  </svg>
                ) : (
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="3,20 8,20 8,14 13,14 13,8 18,8 18,4"/>
                  </svg>
                )}
                {property.buildingType}
              </span>
            </>
          )}
        </div>

        {/* Location */}
        <div className="flex items-center gap-1 text-xs text-gray-400 mb-2">
          <MapPin size={11} />
          <span>{property.community}</span>
          <span className="ml-1 text-gray-300">·</span>
          <span>{property.district}</span>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1">
          {property.tags.filter(t => t !== 'VR看房').slice(0, 3).map((tag) => (
            <span key={tag} className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
