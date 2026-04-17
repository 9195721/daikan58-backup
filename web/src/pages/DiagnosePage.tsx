import { useEffect, useState } from 'react';

export default function DiagnosePage() {
  const [info, setInfo] = useState<any>({});

  useEffect(() => {
    const results: any = {
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      href: window.location.href,
      jsLoaded: false,
      jsErrors: [],
      rootContent: null,
      reactRoot: null,
    };

    // 检查 root div 内容
    const rootEl = document.getElementById('root');
    results.rootContent = rootEl ? rootEl.innerHTML.substring(0, 200) : 'NOT FOUND';
    results.rootChildren = rootEl ? rootEl.children.length : 0;

    // 检查 React
    try {
      // @ts-ignore
      const reactEl = window.__REACT_DEVTOOLS_GLOBAL_HOOK__;
      results.reactDevTools = !!reactEl;
    } catch(e: any) {
      results.reactDevToolsError = e.message;
    }

    // 检查 JS 文件
    const scripts = Array.from(document.querySelectorAll('script[src]'));
    results.scripts = scripts.map(s => ({
      src: s.getAttribute('src'),
      loaded: (s as HTMLScriptElement).readyState || 'unknown'
    }));

    // 检查 localStorage
    try {
      results.localStorage = {
        hasToken: !!localStorage.getItem('admin_token'),
        keys: Object.keys(localStorage)
      };
    } catch(e: any) {
      results.localStorageError = e.message;
    }

    // 等待 DOM 渲染完成
    setTimeout(() => {
      const rootEl2 = document.getElementById('root');
      setInfo({
        ...results,
        rootAfterRender: rootEl2 ? rootEl2.innerHTML.substring(0, 500) : 'NOT FOUND',
        rootChildrenAfterRender: rootEl2 ? rootEl2.children.length : 0,
      });
    }, 2000);
  }, []);

  return (
    <div style={{ padding: 20, fontFamily: 'monospace', fontSize: 12 }}>
      <h2>🔍 诊断信息</h2>
      <pre style={{ background: '#f5f5f5', padding: 10, overflow: 'auto', maxHeight: 500 }}>
        {JSON.stringify(info, null, 2)}
      </pre>
    </div>
  );
}
