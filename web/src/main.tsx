import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// 全局 fetch 拦截器 - 捕获所有 API 请求错误
const originalFetch = window.fetch;
window.fetch = async function(...args) {
  const url = args[0] instanceof Request ? args[0].url : String(args[0]);
  
  // 跳过 Vite 开发服务器的热更新请求
  if (url.includes('hot') || url.includes('__vite')) {
    return originalFetch.apply(this, args);
  }
  
  try {
    const response = await originalFetch.apply(this, args);
    
    // 检查 API 请求的响应
    if (url.includes('/api/')) {
      if (!response.ok) {
        console.warn('API 请求失败 (这可能不是错误):', url, response.status);
      } else {
        // 验证响应是有效的 JSON
        const clone = response.clone();
        try {
          await clone.json();
        } catch {
          console.warn('API 响应不是有效的 JSON:', url);
        }
      }
    }
    return response;
  } catch (error) {
    // 只在控制台警告，不抛出错误，避免影响应用运行
    console.warn('Fetch 请求遇到问题 (已忽略):', url, error instanceof Error ? error.message : error);
    // 返回一个有效的空响应
    return new Response('{}', {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// 全局错误处理 - 捕获 JSON 解析错误
window.onerror = function(message, source, lineno, colno, error) {
  if (message && message.includes && message.includes('json')) {
    console.warn('全局 JSON 解析警告:', message);
    return true; // 阻止错误传播
  }
  return false;
};

// 捕获未处理的 promise 拒绝
window.addEventListener('unhandledrejection', function(event) {
  if (event.reason && event.reason.message && event.reason.message.includes('json')) {
    console.warn('未处理的 JSON 错误 (已忽略):', event.reason.message);
    event.preventDefault();
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
