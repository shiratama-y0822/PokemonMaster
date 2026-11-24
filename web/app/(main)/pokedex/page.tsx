"use client";

import { ApiError, apiRequest } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";

const TYPE_NAMES = [
  "ノーマル", "くさ", "ほのお", "みず", "でんき", "むし",
  "ひこう", "いわ", "どく", "じめん", "こおり", "かくとう",
  "エスパー", "ゴースト", "ドラゴン", "あく", "はがね", "フェアリー",
];

type Pokemon = {
  pokemonId: number;
  name: string;
  image: string;
};

export default function PokedexPage() {
  const router = useRouter();
  const [pokemon, setPokemon] = useState<Pokemon[] | null>(null);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchConditions, setSearchConditions] = useState<{
    keyword: string;
    typeId: string;
  } | null>(null);
  const [currentQuery, setCurrentQuery] = useState("");
  useEffect(() => {
    let active = true;

    const query = window.location.search.slice(1);
    const params = new URLSearchParams(query);
    const keyword = params.get("pokemonId") ?? params.get("name") ?? "";
    const typeId = params.get("typeId") ?? "";

    apiRequest<Pokemon[]>(query ? `/pokedex?${query}` : "/pokedex")
      .then((result) => {
        if (!active) return;
        setPokemon(result ?? []);
        setCurrentQuery(query);
        setSearchConditions(keyword || typeId ? { keyword, typeId } : null);
      })
      .catch((cause) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          router.replace("/login");
          return;
        }
        setError("図鑑を取得できませんでした。");
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (searching) return;

    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();

    const keyword = String(form.get("keyword") ?? "").trim();
    const typeId = String(form.get("typeId") ?? "").trim();

    if (keyword) {
      if (/^\d+$/.test(keyword)) {
        params.set("pokemonId", keyword);
      } else {
        params.set("name", keyword);
      }
    }
    if (typeId) params.set("typeId", typeId);

    const query = params.toString();
    const path = query ? `/pokedex?${query}` : "/pokedex";

    setSearching(true);
    setSearchError("");

    try {
      const result = await apiRequest<Pokemon[]>(path);
      setPokemon(result ?? []);
      setCurrentQuery(query);
      window.history.replaceState(null, "", path);
      setSearchConditions(keyword || typeId ? { keyword, typeId } : null);
      setError("");
      dialogRef.current?.close();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        router.replace("/login");
        return;
      }

      setSearchError(
        cause instanceof ApiError && cause.status === 400
          ? "入力内容を確認してください。"
          : "検索に失敗しました。もう一度お試しください。",
      );
    } finally {
      setSearching(false);
    }
  }

  return (
    <section>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className="rounded border bg-white px-4 py-2 hover:bg-slate-100"
        >
          検索
        </button>
      </div>

      {searchConditions && (
        <div className="mx-auto mt-5 w-full max-w-3xl rounded border-2 border-slate-200 bg-white p-5 text-sm">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-5">
            <span className="w-fit min-w-28 rounded bg-black px-4 py-1 text-center font-bold text-white">
              検索
            </span>

            <div className="space-y-2 font-semibold">
              {searchConditions.keyword &&
                !/^\d+$/.test(searchConditions.keyword) && (
                  <p>フリーワード：{searchConditions.keyword}</p>
                )}

              {searchConditions.typeId && (
                <div className="flex items-start gap-1">
                  <span>タイプ：</span>
                  <span className="flex flex-col items-center">
                    <Image
                      src={`/type-icons/${searchConditions.typeId}.png`}
                      alt=""
                      width={24}
                      height={24}
                    />
                    <span className="text-[10px]">
                      {TYPE_NAMES[Number(searchConditions.typeId) - 1]}
                    </span>
                  </span>
                </div>
              )}

              <p>
                ずかん番号：
                {/^\d+$/.test(searchConditions.keyword)
                  ? searchConditions.keyword
                  : "1～1025"}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
            <span className="w-fit min-w-28 rounded bg-black px-4 py-1 text-center font-bold text-white">
              表示順
            </span>
            <span className="font-semibold">ずかん番号順</span>
          </div>
        </div>
      )}

      {error && <p role="alert">{error}</p>}
      {!error && pokemon === null && <p>読み込み中...</p>}
      {pokemon?.length === 0 && <p>見つかりませんでした。</p>}

      {pokemon && pokemon.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {pokemon.map((item) => (
            <div
              key={item.pokemonId}
              className="rounded border bg-white p-4 text-center"
            >
              <Link href={`/pokedex/${item.pokemonId}${currentQuery ? `?${currentQuery}` : ""}`}>
                <Image
                  src={item.image}
                  alt={item.name}
                  width={120}
                  height={120}
                  className="mx-auto h-28 w-28 object-contain"
                />
              </Link>
              <p className="mt-2 font-medium">{item.name}</p>
            </div>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        className="m-auto w-full max-w-2xl rounded border bg-white p-6 shadow-xl backdrop:bg-black/50"
      >
        <form onSubmit={handleSearch} className="space-y-4">
          <h2 className="text-xl font-bold">ポケモンを検索</h2>

          <label className="block font-bold">
            フリーワード
            <input
              name="keyword"
              type="text"
              placeholder="なまえやずかん番号でさがす"
              className="mt-2 block w-full rounded border p-3 font-normal"
            />
          </label>

          <fieldset>
            <legend className="font-bold">タイプ</legend>

            <label className="mt-2 inline-flex items-center gap-2 text-sm">
              <input type="radio" name="typeId" value="" defaultChecked />
              指定なし
            </label>

            <div className="mt-3 grid grid-cols-4 gap-1 sm:grid-cols-9">
              {TYPE_NAMES.map((name, index) => (
                <label key={name} className="cursor-pointer text-center">
                  <input
                    type="radio"
                    name="typeId"
                    value={index + 1}
                    className="peer sr-only"
                  />
                  <span className="flex justify-center rounded p-1 peer-checked:ring-2 peer-checked:ring-red-500">
                    <Image
                      src={`/type-icons/${index + 1}.png`}
                      alt=""
                      width={44}
                      height={44}
                    />
                  </span>
                  <span className="block whitespace-nowrap text-[10px]">{name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {searchError && <p role="alert" className="text-red-600">{searchError}</p>}

          <div className="flex flex-wrap justify-end gap-2">
            <button type="reset" className="rounded border px-3 py-2">
              条件をリセット
            </button>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded border px-3 py-2"
            >
              閉じる
            </button>
            <button
              type="submit"
              disabled={searching}
              className="rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50"
            >
              {searching ? "検索中..." : "検索する"}
            </button>
          </div>
        </form>
      </dialog>
    </section >
  );
}