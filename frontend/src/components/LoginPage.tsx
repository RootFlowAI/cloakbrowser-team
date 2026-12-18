import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, PanelsTopLeft } from "lucide-react";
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
    <main className="min-h-dvh grid place-items-center px-5 bg-[radial-gradient(ellipse_at_top,#1d2038,transparent_65%)]">
      <section className="w-full max-w-[388px] rounded-2xl border border-white/10 bg-[#14151c] p-8 shadow-2xl">
        <div className="flex items-center gap-2 text-sm font-semibold mb-9">
          <PanelsTopLeft size={22} className="text-indigo-400" /> CloakBrowser Team
        </div>
        <h1 className="text-2xl font-semibold tracking-tight mb-7">登录共享浏览器</h1>
        <form onSubmit={handleSubmit}>
          <label htmlFor="password" className="block text-sm mb-2 text-gray-300">访问密码</label>
          <div className="relative">
            <LockKeyhole className="absolute left-3 top-3.5 size-4 text-gray-500" />
            <input
              id="password"
              type={visible ? "text" : "password"}
              className="input h-11 pl-10 pr-11 bg-black/25 border-white/15"
              value={token}
              autoComplete="current-password"
              onChange={(e) => setToken(e.target.value)}
              autoFocus
              required
            />
            <button
              type="button"
              aria-label={visible ? "隐藏密码" : "显示密码"}
              className="absolute top-0 right-0 p-3.5 text-gray-400 hover:text-gray-100"
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {error && <p role="alert" className="text-red-400 text-sm mt-3">{error}</p>}
          <button type="submit" disabled={loading || !token}
            className="btn-primary flex items-center justify-center gap-2 w-full mt-5 h-11 disabled:opacity-60">
            {loading ? "正在登录…" : "登录"} <ArrowRight size={16} />
          </button>
        </form>
      </section>
    </main>
  );
}
