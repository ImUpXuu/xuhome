import { useEffect, useRef, useState } from 'react';
import { init } from '@waline/client';
import '@waline/client/waline.css';
import { siteConfig } from '../config/site';

interface Toast {
  kind: 'success' | 'error' | '';
  text: string;
}

export function WalineComment() {
  const containerRef = useRef<HTMLDivElement>(null);
  const walineInstanceConfig = useRef<any>(null);
  const lastPathRef = useRef<string>('');
  const toastTimerRef = useRef<number | undefined>(undefined);
  const [toast, setToast] = useState<Toast>({ kind: '', text: '' });

  // 评论提交结果弹窗提示，3.5 秒后自动消失
  const showToast = (kind: 'success' | 'error', text: string) => {
    window.clearTimeout(toastTimerRef.current);
    setToast({ kind, text });
    toastTimerRef.current = window.setTimeout(() => setToast({ kind: '', text: '' }), 3500);
  };

  // 计算评论绑定的路由 path
  const resolvedPath = () => {
    let p = window.location.pathname.replace(/\/+/g, '/');
    if (!p.endsWith('/')) p += '/';
    return p;
  };

  const initWaline = () => {
    if (!containerRef.current) return;
    const p = resolvedPath();
    lastPathRef.current = p;
    // 先销毁旧实例，再按新路径重新初始化（View Transitions 切换文章/页面时）
    walineInstanceConfig.current?.destroy();
    walineInstanceConfig.current = init({
      el: containerRef.current,
      serverURL: siteConfig.waline.serverURL,
      path: p,
      dark: 'html.dark',
      search: false,
      imageUploader: false,
    });
  };

  useEffect(() => {
    const handleRejection = (e: PromiseRejectionEvent) => {
      if (e.reason && e.reason.message === 'Failed to fetch') {
        e.preventDefault();
        console.warn('Waline fetch failed globally intercepted.');
      }
    };
    window.addEventListener('unhandledrejection', handleRejection);

    initWaline();

    // 拦截 Waline 提交评论的 POST 响应，成功/失败都弹窗提示
    const origFetch = window.fetch;
    const commentEndpoint = (siteConfig.waline.serverURL || '').replace(/\/+$/, '');
    (window as any).fetch = (...args: any[]) => {
      const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
      const method = (args[1]?.method || 'GET') as string;
      const isCommentPost =
        method.toUpperCase() === 'POST' &&
        url.startsWith(commentEndpoint) &&
        url.includes('/comment');
      return origFetch.apply(window, args as any).then((resp: Response) => {
        if (isCommentPost) {
          // 克隆响应读取结果（不影响 waline 自身消费）
          resp.clone().json().then((data: any) => {
            if (resp.ok && (data?.errno === 0 || data?.data?.objectId || data?.data?.id)) {
              showToast('success', '✓ 评论发送成功');
            } else {
              showToast('error', `✗ 评论发送失败${data?.errmsg ? `：${data.errmsg}` : ''}`);
            }
          }).catch(() => {
            if (resp.ok) showToast('success', '✓ 评论发送成功');
            else showToast('error', '✗ 评论发送失败，请稍后再试');
          });
        }
        return resp;
      }).catch((err: any) => {
        if (isCommentPost) showToast('error', '✗ 评论发送失败，请检查网络后重试');
        throw err;
      });
    };

    // View Transitions 每次导航完成后重新对齐评论路由
    const onPageLoad = () => {
      if (resolvedPath() !== lastPathRef.current) {
        initWaline();
      }
    };
    document.addEventListener('astro:page-load', onPageLoad);

    return () => {
      walineInstanceConfig.current?.destroy();
      document.removeEventListener('astro:page-load', onPageLoad);
      window.removeEventListener('unhandledrejection', handleRejection);
      window.clearTimeout(toastTimerRef.current);
      (window as any).fetch = origFetch;
    };
  }, []);

  return (
    <div className="waline-custom-theme bg-white dark:bg-slate-800 border-4 border-[#0284c7] p-3 sm:p-5 shadow-[6px_6px_0px_0px_#0284c7] sm:shadow-[8px_8px_0px_0px_#0284c7] rounded-sm mt-8">
      <h3 className="text-xl font-black text-[#0284c7] border-b-4 border-[#0284c7] pb-2 mb-4 uppercase inline-block pr-6 tracking-widest relative">
        Comments
        <div className="absolute -top-2 -right-3 w-4 h-4 bg-[#fde68a] border-2 border-[#0284c7] shadow-[2px_2px_0px_0px_#0284c7] rounded-sm transform rotate-12"></div>
      </h3>
      <div ref={containerRef} />
      {toast.kind && (
        <div
          role="status"
          className="fixed left-1/2 bottom-8 z-[9999] -translate-x-1/2 px-5 py-3 border-4 rounded-sm font-black text-sm shadow-[6px_6px_0px_0px_rgba(0,0,0,0.35)]"
          style={
            toast.kind === 'success'
              ? { background: '#dcfce7', color: '#15803d', borderColor: '#16a34a' }
              : { background: '#fee2e2', color: '#b91c1c', borderColor: '#dc2626' }
          }
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
