import { Phone, MessageCircle } from 'lucide-react';

export interface DemandItem {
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
  approved?: boolean;
  createdAt: string;
}

interface DemandCardProps {
  item: DemandItem;
  index?: number;
}

export default function DemandCard({ item, index = 0 }: DemandCardProps) {
  return (
    <div
      className="bg-white rounded-2xl shadow-md border border-gray-100 p-4 min-w-[280px] max-w-[280px] flex flex-col gap-3 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 animate-fade-in"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      {/* Header: 头像 + 姓名 + 需求类型 */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white ${
            item.wantType === '买房' ? 'bg-purple-500' : 'bg-blue-500'
          }`}>
            {item.name.charAt(0)}
          </div>
          <div>
            <div className="font-semibold text-gray-800 text-sm">{item.name}</div>
            <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
              item.wantType === '买房'
                ? 'bg-purple-50 text-purple-600'
                : 'bg-blue-50 text-blue-600'
            }`}>
              {item.wantType}
            </span>
          </div>
        </div>
        {/* 预算标签 */}
        {item.budget && (
          <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full whitespace-nowrap">
            {item.budget}
          </span>
        )}
      </div>

      {/* 需求详情 */}
      <div className="flex flex-wrap gap-1.5">
        {item.district && (
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            📍 {item.district}
          </span>
        )}
        {item.rooms && (
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            🏠 {item.rooms}
          </span>
        )}
        {item.area && (
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            📐 {item.area}㎡
          </span>
        )}
      </div>

      {/* 备注 */}
      {item.notes && (
        <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">{item.notes}</p>
      )}

      {/* 联系方式 */}
      <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
        <a
          href={`tel:${item.phone}`}
          className="flex-1 flex items-center justify-center gap-1.5 bg-green-50 hover:bg-green-100 text-green-700 text-xs font-medium py-2 rounded-xl transition-colors"
        >
          <Phone size={13} />
          打电话
        </a>
        {item.wechat && (
          <a
            href={`weixin://${item.wechat}`}
            className="flex-1 flex items-center justify-center gap-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-medium py-2 rounded-xl transition-colors"
          >
            <MessageCircle size={13} />
            加微信
          </a>
        )}
      </div>
    </div>
  );
}
