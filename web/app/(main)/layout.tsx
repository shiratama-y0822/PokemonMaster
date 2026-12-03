"use client";

import { ApiError, apiRequest } from "@/lib/api";
import { menuItems, routes } from "@/lib/navigation";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

type HomeResponse = {
  nickname: string;
  pokemonCaught: number;
};

const homeItems = menuItems;

const homeColors = [
  "bg-sky-100",
  "bg-yellow-100",
  "bg-rose-100",
  "bg-emerald-100",
];

export default function MainLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === routes.home;
  const publicPaths: string[] = [
    routes.root,
    routes.register,
    routes.login,
    routes.loginFailed,
  ];
  const isAuthenticatedPage = !publicPaths.includes(pathname);
  const showSidebar = isAuthenticatedPage && !isHome;

  const [checkedPath, setCheckedPath] = useState<string | null>(null);
  const [home, setHome] = useState<HomeResponse | null>(null);
  const [homeError, setHomeError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const typeDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadHome() {
      try {
        const result = await apiRequest<HomeResponse>("/home");
        if (!cancelled) {
          setHome(result);
          setCheckedPath(pathname);
          setHomeError("");

          if (pathname === routes.login) {
            router.replace(routes.home);
          }
        }
      } catch (error) {
        if (cancelled) return;
        setHome(null);
        setCheckedPath(null);

        if (error instanceof ApiError && error.status === 401) {
          if (isAuthenticatedPage) router.replace(routes.login)
          return;
        }

        if (isAuthenticatedPage) {
          setHomeError("ホーム情報を取得できませんでした。");
        }
      }
    }

    void loadHome();
    return () => {
      cancelled = true;
    };
  }, [pathname, isAuthenticatedPage, router]);

  async function handleLogout() {
    if (loggingOut) return;

    setLogoutError("");
    setLoggingOut(true);

    try {
      await apiRequest<null>("/logout", { method: "POST" });
      setHome(null);
      router.replace(routes.login);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setHome(null);
        router.replace(routes.login);
        return;
      }
      setLogoutError("ログアウトに失敗しました。もう一度お試しください。");
    } finally {
      setLoggingOut(false);
    }
  }

  if (isAuthenticatedPage && (checkedPath !== pathname || !home)) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        {homeError ? (
          <p role="alert">{homeError}</p>
        ) : (
          <p>ログイン状態を確認中...</p>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex h-16 items-center justify-between border-b bg-white px-6">
        {isAuthenticatedPage ? (
          <Link href={routes.home} className="text-xl font-bold">
            Pokemon Master
          </Link>
        ) : (
          <span className="text-xl font-bold">Pokemon Master</span>
        )}

        <div className="flex items-center gap-4">
          {home && <span>{home.nickname}さん</span>}

          <button
            type="button"
            onClick={() => typeDialogRef.current?.showModal()}
            className="rounded border px-4 py-2 hover:bg-slate-100"
          >
            タイプ相性表
          </button>

          {home && (
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded border px-4 py-2 hover:bg-slate-100"
            >
              ログアウト
            </button>
          )}
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-4rem)]">
        {showSidebar && (
          <aside className="w-60 shrink-0 border-r bg-white p-4">
            <nav aria-label="メインナビゲーション" className="space-y-2">
              {menuItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onNavigate={(event) => {
                    if (item.href !== routes.pokedex) return;

                    event.preventDefault();
                    if (pathname === item.href) {
                      window.location.reload();
                    } else {
                      window.location.assign(item.href);
                    }
                  }}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`block rounded px-3 py-2 ${pathname === item.href
                    ? "bg-sky-100 font-bold text-sky-900"
                    : "hover:bg-slate-100"
                    }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>
        )}

        <main className="min-w-0 flex-1 p-8">
          {isHome && (
            homeError ? (
              <p role="alert">{homeError}</p>
            ) : home ? (
              <div className="mx-auto max-w-3xl">
                <nav
                  aria-label="ホームメニュー"
                  className="grid grid-cols-1 gap-5 sm:grid-cols-3"
                >
                  {homeItems.map((item, index) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`rounded border p-6 text-center font-bold hover:brightness-95 ${homeColors[index]}`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>

                <div className="mx-auto mt-8 w-fit rounded border bg-violet-100 px-8 py-5 text-center">
                  <p>捕まえたポケモンの数</p>
                  <p className="text-2xl font-bold">{home.pokemonCaught}匹</p>
                </div>
              </div>
            ) : (
              <p>読み込み中...</p>
            )
          )}

          {logoutError && (
            <p role="alert" className="mt-4 text-sm text-red-600">
              {logoutError}
            </p>
          )}

          {children}
        </main>
      </div>

      <dialog
        ref={typeDialogRef}
        aria-labelledby="type-relations-title"
        className="m-auto max-h-[90dvh] w-[96vw] max-w-6xl overflow-y-auto rounded bg-white p-4 shadow-xl backdrop:bg-black/50"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="type-relations-title" className="text-xl font-bold">
            タイプ相性表
          </h2>
          <button
            type="button"
            aria-label="タイプ相性表を閉じる"
            onClick={() => typeDialogRef.current?.close()}
            className="rounded border px-3 py-1"
          >
            ×
          </button>
        </div>

        <div className="overflow-x-auto">
          <Image
            src="/type-relations.svg"
            alt="タイプ相性表。左が攻撃タイプ、上が防御タイプ。◎は効果ばつぐん、▲はいまひとつ、×は効果なし。"
            width={1056}
            height={1004}
            unoptimized
            className="block h-auto max-h-[calc(90dvh-6rem)] max-w-full"
          />
        </div>
      </dialog>
    </div>
  );
}