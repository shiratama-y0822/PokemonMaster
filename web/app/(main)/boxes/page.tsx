"use client";

import Image from "next/image";
import { ApiError, apiRequest } from "@/lib/api";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { routes } from "@/lib/navigation";

const TYPE_NAMES = [
  "ノーマル", "くさ", "ほのお", "みず", "でんき", "むし",
  "ひこう", "いわ", "どく", "じめん", "こおり", "かくとう",
  "エスパー", "ゴースト", "ドラゴン", "あく", "はがね", "フェアリー",
];

type BoxItem = {
  boxId: number;
  name: string;
  image: string;
};

export default function BoxPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const partyId = searchParams.get("partyId");
  const position = searchParams.get("position");
  const mode = searchParams.get("mode");
  const isPartyAddMode =
    (mode === "add" || mode === "change") &&
    partyId !== null &&
    position !== null;
  const [boxes, setBoxes] = useState<BoxItem[] | null>(null);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searched, setSearched] = useState(false);
  const [partyAdding, setPartyAdding] = useState(false);

  useEffect(() => {
    let active = true;

    apiRequest<BoxItem[]>("/boxes")
      .then((result) => {
        if (!active) return;
        setBoxes(result ?? []);
      })
      .catch((cause) => {
        if (!active) return;

        if (cause instanceof ApiError && cause.status === 401) {
          router.replace(routes.login);
          return;
        }
        setError("ボックスを取得できませんでした。");
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (searching) return;

    const form = new FormData(event.currentTarget);
    const keyword = String(form.get("keyword") ?? "").trim();
    const typeId = String(form.get("typeId") ?? "");
    const params = new URLSearchParams();

    if (keyword) {
      params.set(/^\d+$/.test(keyword) ? "pokemonId" : "name", keyword);
    }
    if (typeId) params.set("typeId", typeId);

    const query = params.toString();
    const path = query ? `/boxes?${query}` : "/boxes";

    setSearching(true);
    setSearchError("");

    try {
      const result = await apiRequest<BoxItem[]>(path);
      setBoxes(result ?? []);
      setSearched(query !== "");
      setError("");
      dialogRef.current?.close();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        router.replace(routes.login);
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

  async function handlePartyAdd(boxId: number) {
    if (
      !isPartyAddMode ||
      partyId === null ||
      position === null ||
      partyAdding
    ) {
      return;
    }

    setPartyAdding(true);
    setError("");

    try {
      const path =
        mode === "change"
          ? `/parties/${partyId}/members/${position}`
          : `/parties/${partyId}/members`;

      const method = mode === "change" ? "PUT" : "POST";

      await apiRequest(path, {
        method,
        body: JSON.stringify({
          boxId,
          position: Number(position),
        }),
      });

      router.push(routes.parties);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        router.replace(routes.login);
        return;
      }

      setError(
        cause instanceof ApiError && cause.status === 409
          ? "指定した枠には、すでにポケモンが登録されています。"
          : "パーティへの追加に失敗しました。",
      );
    } finally {
      setPartyAdding(false);
    }
  }

  return (
    <section>
      <h1 className="text-2xl font-bold">ボックス</h1>

      <div className="mt-4 flex justify-end gap-2">
        <Link
          href={routes.boxForm}
          className="rounded border bg-white px-4 py-2 hover:bg-slate-100"
        >
          追加
        </Link>
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className="rounded border bg-white px-4 py-2 hover:bg-slate-100"
        >
          検索
        </button>
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-red-600">{error}</p>
      ) : boxes === null ? (
        <p className="mt-4">読み込み中...</p>
      ) : boxes.length === 0 ? (
        <p className="mt-4">
          {searched
            ? "条件に一致するポケモンは見つかりませんでした。"
            : "捕まえたポケモンはまだいません。"}
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {boxes.map((item) => (
            isPartyAddMode ? (
              <button
                key={item.boxId}
                type="button"
                disabled={partyAdding}
                onClick={() => void handlePartyAdd(item.boxId)}
                className="block w-full rounded border bg-white p-4 text-center hover:bg-slate-100 disabled:opacity-50"
              >
                <Image
                  src={item.image}
                  alt={item.name}
                  width={120}
                  height={120}
                  className="mx-auto h-28 w-28 object-contain"
                />
                <p className="mt-2 font-medium">{item.name}</p>
              </button>
            ) : (
              <Link
                key={item.boxId}
                href={routes.boxDetail(item.boxId)}
                className="block rounded border bg-white p-4 text-center hover:bg-slate-100"
              >
                <Image
                  src={item.image}
                  alt={item.name}
                  width={120}
                  height={120}
                  className="mx-auto h-28 w-28 object-contain"
                />
                <p className="mt-2 font-medium">{item.name}</p>
              </Link>
            )
          ))}
        </div>
      )
      }

      <dialog
        ref={dialogRef}
        className="m-auto w-full max-w-2xl rounded border bg-white p-6 shadow-xl backdrop:bg-black/50"
      >
        <form onSubmit={handleSearch} className="space-y-4">
          <h2 className="text-xl font-bold">ボックスのポケモンを検索</h2>

          <label className="block font-bold">
            フリーワード
            <input
              name="keyword"
              type="text"
              placeholder="名前・ニックネーム・図鑑番号"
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
                  <span className="block whitespace-nowrap text-[10px]">
                    {name}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {searchError && (
            <p role="alert" className="text-red-600">{searchError}</p>
          )}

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