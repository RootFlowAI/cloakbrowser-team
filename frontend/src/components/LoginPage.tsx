import { useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown, CircleHelp, Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import { Brand, BrowserArt } from "./Brand";
import { api, ApiError, type Role } from "../lib/api";

interface LoginPageProps {
  onSuccess: (role: Role) => void;
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const [token, setToken] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await api.login(token);
      onSuccess(result.role);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? "访问密码有误，请重试" : "登录失败，请检查服务器连接");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <header><Brand /></header>
      <div className="login-sky" aria-hidden="true"><BrowserArt /></div>
      <section className="login-panel">
        <h1>欢迎回来</h1>
        <p className="mt-3 text-[15px] text-slate-500">输入访问密码，进入团队共享浏览器</p>
        <form onSubmit={handleSubmit} className="mt-9">
          <label htmlFor="password" className="mb-2.5 block text-sm font-semibold">访问密码</label>
          <div className="relative">
            <LockKeyhole className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-500" />
            <input
              id="password"
              type={visible ? "text" : "password"}
              className="input h-[52px] rounded-xl px-12 text-base"
              value={token}
              aria-invalid={Boolean(error)}
              placeholder="请输入访问密码"
              autoComplete="current-password"
              onChange={(event) => {
                setToken(event.target.value);
                setError(null);
              }}
              required
            />
            <button type="button" aria-label={visible ? "隐藏密码" : "显示密码"}
              className="absolute top-0 right-0 grid size-[52px] place-items-center text-slate-500 hover:text-accent"
              onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {error && <p role="alert" className="text-red-600 text-sm mt-3">{error}</p>}
          <button type="submit" disabled={loading}
            className="btn-primary flex items-center justify-center gap-2 w-full mt-5 h-[52px] rounded-xl text-base">
            {loading ? <><Loader2 size={17} className="animate-spin" /> 正在登录…</> : <>登录 <ArrowRight size={18} /></>}
          </button>
        </form>
        <details className="login-help group">
          <summary className="inline-flex cursor-pointer items-center gap-1.5 hover:text-accent">
            <CircleHelp size={15} /> 如何获取访问密码？
            <ChevronDown size={14} className="transition-transform group-open:rotate-180" />
          </summary>
          <p>请向团队管理员获取访问密码。管理员可在部署目录的 .env 文件中查看两种角色的密码。</p>
        </details>
      </section>
    </main>
  );
}
