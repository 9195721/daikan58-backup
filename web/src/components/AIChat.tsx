import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, Home, Building2, Key, Sparkles, Bot, Phone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getChatEngine } from '../services/localChatEngine';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  isLocal?: boolean; // 标记是否为本地回答
}

// 快速问题快捷入口
const QUICK_QUESTIONS = [
  { label: '二手房有哪些？', icon: Home, query: '二手房有哪些？推荐几个优质的' },
  { label: '帮我卖房', icon: Bot, query: '帮我卖房，我想出售一套吉林的房产' },
  { label: '新楼盘有哪些？', icon: Building2, query: '新楼盘有哪些？' },
];

export default function AIChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: '您好！我是**安安**，安鑫看房吉林的AI助手 😊\n\n我现在可以帮您解决**买房、卖房、租房**所有问题。\n\n请问有什么可以帮到您？',
      isLocal: true,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // 滚动到底部
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen]);

  // 发送消息
  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Message = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setError('');

    try {
      // 获取引擎实例并异步刷新最新数据
      const engine = getChatEngine();
      await engine.refresh(); // 确保用最新 COS 数据
      console.log('AIChat: Engine loaded, processing:', text);
      const { answer, needsHuman } = engine.process(text);
      console.log('AIChat: Got answer:', answer.substring(0, 50) + '...');

      // 添加AI回答
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: answer, isLocal: true },
      ]);

      // 如果需要人工，记录一下（未来可以接入人工客服）
      if (needsHuman) {
        console.log('用户问题需要人工介入:', text);
      }
    } catch (err) {
      console.error('聊天错误:', err);
      const errorMessage = err instanceof Error ? err.message : '未知错误';
      setError('出错: ' + errorMessage);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: '抱歉，出了点问题 😅\n\n错误信息：' + errorMessage + '\n\n您可以：\n• 拨打客服电话：**18686321666**\n• 刷新页面重试',
          isLocal: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // 快捷问题点击
  const handleQuickQuestion = (q: string) => {
    sendMessage(q);
  };

  // 快捷按钮点击跳转到对应页面
  const handleQuickLink = (type: string, district?: string) => {
    if (district) {
      navigate(`/list?type=${type}&district=${district}`);
    } else {
      navigate(`/list?type=${type}`);
    }
    setIsOpen(false);
  };

  // 渲染消息内容（支持简单的markdown-like格式）
  const renderContent = (content: string) => {
    return content.split('\n').map((line, i) => {
      // 处理粗体 **文字**
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <p key={i} className="mb-1.5 last:mb-0">
          {parts.map((part, j) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <strong key={j} className="font-semibold text-primary-700">
                {part.slice(2, -2)}
              </strong>
            ) : (
              <span key={j}>{part}</span>
            )
          )}
        </p>
      );
    });
  };

  return (
    <>
      {/* 悬浮按钮 */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed top-20 left-6 z-50 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 ${
          isOpen
            ? 'bg-gray-600 text-white rotate-0'
            : 'bg-primary-600 text-white hover:bg-primary-700 hover:shadow-xl hover:scale-110'
        }`}
        style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}
        title={isOpen ? '关闭客服' : 'AI智能客服 - 可查询实时房源'}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={26} />}
        {/* 未读气泡 */}
        {!isOpen && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
            <span className="w-2 h-2 bg-white rounded-full" />
          </span>
        )}
      </button>

      {/* 聊天窗口 */}
      {isOpen && (
        <div
          className="fixed top-[88px] left-6 z-50 w-[380px] max-w-[calc(100vw-48px)] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          style={{ height: '580px', maxHeight: 'calc(100vh - 120px)' }}
        >
          {/* 头部 */}
          <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-5 py-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <span className="text-2xl">🤖</span>
              </div>
              <div>
                <div className="text-white font-semibold text-base">安安 AI 客服</div>
                <div className="text-primary-100 text-xs flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-green-300 rounded-full inline-block" />
                  在线 · 可查询实时房源
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="tel:18686321666"
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                title="拨打电话"
              >
                <Phone size={14} className="text-white" />
              </a>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              >
                <X size={16} className="text-white" />
              </button>
            </div>
          </div>

          {/* 消息区域 */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-gray-50">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white rounded-br-md'
                      : 'bg-white text-gray-700 rounded-bl-md shadow-sm border border-gray-100'
                  }`}
                  style={{ wordBreak: 'break-word' }}
                >
                  {renderContent(msg.content)}
                  {msg.role === 'assistant' && msg.isLocal && i > 0 && (
                    <div className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                      <Bot size={10} />
                      基于实时数据
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* 加载中 */}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white rounded-2xl rounded-bl-md shadow-sm border border-gray-100 px-4 py-3 flex items-center gap-2">
                  <Loader2 size={16} className="text-primary-600 animate-spin" />
                  <span className="text-sm text-gray-500">安安正在查询...</span>
                </div>
              </div>
            )}

            {/* 快捷问题（第一条消息后显示） */}
            {messages.length === 1 && !isLoading && (
              <div className="mt-2">
                <p className="text-xs text-gray-400 mb-2 text-center">试试这样问我：</p>
                <div className="grid grid-cols-2 gap-2">
                  {QUICK_QUESTIONS.map((q) => (
                    <button
                      key={q.label}
                      onClick={() => handleQuickQuestion(q.query)}
                      className="flex items-center gap-1.5 px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs text-gray-600 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all"
                    >
                      <q.icon size={12} />
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 底部导航：类型 + 热门区域 */}
            {messages.length >= 2 && !isLoading && (
              <div className="pt-2 space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { label: '🏠 二手房', type: '二手房' },
                    { label: '🏢 新楼盘', type: '新房' },
                  ].map((item) => (
                    <button
                      key={item.type}
                      onClick={() => handleQuickLink(item.type)}
                      className="px-2 py-2 bg-white rounded-lg border border-gray-200 text-xs text-gray-600 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all text-center"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { label: '🏙 丰满区', type: '二手房', district: '丰满区' },
                    { label: '🏙 昌邑区', type: '二手房', district: '昌邑区' },
                  ].map((item) => (
                    <button
                      key={item.district}
                      onClick={() => handleQuickLink(item.type, item.district)}
                      className="px-2 py-2 bg-white rounded-lg border border-gray-200 text-xs text-gray-600 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all text-center"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 客服热线提示 */}
            {messages.length >= 2 && !isLoading && (
              <div className="pt-2 text-center">
                <a
                  href="tel:18686321666"
                  className="inline-flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-700"
                >
                  <Phone size={12} />
                  人工服务：18686321666
                </a>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* 输入框 */}
          <div className="shrink-0 px-4 py-3 bg-white border-t border-gray-100">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
                placeholder="输入您的问题，如：丰满区二手房..."
                className="flex-1 px-4 py-2.5 bg-gray-100 rounded-full text-sm outline-none focus:ring-2 focus:ring-primary-300 focus:bg-white transition-all"
                disabled={isLoading}
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || isLoading}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  input.trim() && !isLoading
                    ? 'bg-primary-600 text-white hover:bg-primary-700'
                    : 'bg-gray-200 text-gray-400'
                }`}
              >
                <Send size={16} />
              </button>
            </div>
            {error && (
              <p className="text-xs text-red-500 mt-1 text-center">{error}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
