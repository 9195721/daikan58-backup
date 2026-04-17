import { Star, Phone, MessageCircle, BadgeCheck } from 'lucide-react';
import type { Agent } from '../data/mockData';

interface Props {
  agent: Agent;
}

export default function AgentCard({ agent }: Props) {
  return (
    <div className="card p-4 flex items-start gap-4">
      <div className="relative shrink-0">
        <img
          src={agent.avatar}
          alt={agent.name}
          className="w-16 h-16 rounded-full bg-gray-100 object-cover"
        />
        <span className="absolute -bottom-1 -right-1 bg-primary-600 rounded-full p-0.5">
          <BadgeCheck size={14} className="text-white" />
        </span>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
          <h3 className="font-semibold text-gray-800">{agent.name}</h3>
          <span className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full font-medium">
            {agent.title}
          </span>
        </div>
        <p className="text-xs text-gray-400 mb-0.5 truncate">{agent.company}</p>
        {'district' in agent && (agent as Agent).district && (
          <span className="inline-block text-xs px-2 py-0.5 bg-primary-50 text-primary-600 rounded-full mb-2">
            {(agent as Agent).district}
          </span>
        )}

        <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
          <div className="flex items-center gap-1">
            <Star size={12} className="text-yellow-400 fill-yellow-400" />
            <span className="font-medium text-gray-700">{agent.rating}</span>
          </div>
          <span className="text-gray-300">|</span>
          <span>成交 <strong className="text-gray-700">{agent.dealCount}</strong> 套</span>
        </div>

        <div className="flex gap-2">
          <a
            href={`tel:${agent.phone}`}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-primary-600 text-white text-xs rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Phone size={13} />
            电话咨询
          </a>
          <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 border border-primary-600 text-primary-600 text-xs rounded-lg hover:bg-primary-50 transition-colors">
            <MessageCircle size={13} />
            在线聊
          </button>
        </div>
      </div>
    </div>
  );
}
