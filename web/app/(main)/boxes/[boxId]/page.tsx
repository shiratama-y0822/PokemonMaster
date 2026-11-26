"use client";

import { ApiError, apiRequest } from "@/lib/api";
import { routes } from "@/lib/navigation";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

type BoxDetail = {
  boxId: number;
  pokemonId: number;
  name: string;
  nickname: string;
  image: string;
  gender: number;
  category: string;
  type: string[];
  height: number;
  weight: number;
  baseStats: {
    hp: number;
    attack: number;
    defense: number;
    specialAttack: number;
    specialDefense: number;
    speed: number;
  };
};

type Weakness = {
  attackTypeId: number;
  multiplier: number;
};

const TYPE_NAMES = [
  "ノーマル", "くさ", "ほのお", "みず", "でんき", "むし",
  "ひこう", "いわ", "どく", "じめん", "こおり", "かくとう",
  "エスパー", "ゴースト", "ドラゴン", "あく", "はがね", "フェアリー",
];

export default function BoxDetailPage() {
  return (
    <Suspense fallback={<p>読み込み中...</p>}>
      <BoxDetailContent />
    </Suspense>
  );
}

function BoxDetailContent() {
  const { boxId } = useParams<{ boxId: string }>();
  const router = useRouter();
  const [box, setBox] = useState<BoxDetail | null | undefined>(undefined);
  const [error, setError] = useState("");
  const weaknessDialogRef = useRef<HTMLDialogElement>(null);
  const [weaknesses, setWeaknesses] = useState<Weakness[] | null>(null);
  const [weaknessError, setWeaknessError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let active = true;

    apiRequest<BoxDetail>(`/boxes/${boxId}`)
      .then((result) => {
        if (active) setBox(result);
      })
      .catch((cause) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          router.replace(routes.login);
          return;
        }
        setError("ポケモンの詳細を取得できませんでした。");
      });

    return () => {
      active = false;
    };
  }, [boxId, router]);

  async function showWeaknesses() {
    if (!box) return;

    setWeaknesses(null);
    setWeaknessError("");
    weaknessDialogRef.current?.showModal();

    try {
      const result = await apiRequest<Weakness[]>(
        `/${box.pokemonId}/weaknesses`,
      );
      setWeaknesses(result ?? []);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        weaknessDialogRef.current?.close();
        router.replace(routes.login);
        return;
      }
      setWeaknessError("弱点を取得できませんでした。");
    }
  }

  async function handleDelete() {
    if (!box || deleting) return;
    if (!window.confirm(`${box.nickname}をボックスから削除しますか？`)) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await apiRequest<void>(`/boxes/${box.boxId}`, {
        method: "DELETE",
      });
      router.replace(routes.boxes);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        router.replace(routes.login);
        return;
      }
      setDeleteError("削除できませんでした。もう一度お試しください。");
    } finally {
      setDeleting(false);
    }
  }

  if (error) return <p role="alert">{error}</p>;
  if (box === undefined) return <p>読み込み中...</p>;
  if (box === null) return <p>ポケモンが見つかりません。</p>;

  const stats = [
    ["HP", box.baseStats.hp],
    ["こうげき", box.baseStats.attack],
    ["ぼうぎょ", box.baseStats.defense],
    ["とくこう", box.baseStats.specialAttack],
    ["とくぼう", box.baseStats.specialDefense],
    ["すばやさ", box.baseStats.speed],
  ] as const;

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            No.{String(box.pokemonId).padStart(4, "0")} {box.nickname}
          </h1>
          {box.nickname !== box.name && (
            <p className="text-sm">ポケモン名：{box.name}</p>
          )}
          <p className="mt-2 text-2xl font-semibold">
            {box.gender === 1 && (
              <span className="text-sky-700" aria-label="オス">♂</span>
            )}
            {box.gender === 2 && (
              <span className="text-pink-700" aria-label="メス">♀</span>
            )}
            {box.gender === 3 && <span className="text-base">不明</span>}
          </p>
        </div>

        <Link
          href={routes.boxes}
          className="rounded border bg-white px-4 py-2"
        >
          戻る
        </Link>
        <Link
          href={routes.boxEdit(box.boxId)}
          className="rounded border bg-white px-4 py-2"
        >
          変更
        </Link>

        <button
          type="button"
          onClick={() => void handleDelete()}
          disabled={deleting}
          className="rounded border bg-white px-4 py-2 disabled:opacity-50"
        >
          {deleting ? "削除中..." : "削除"}
        </button>

        <button
          type="button"
          onClick={() => void showWeaknesses()}
          className="rounded border bg-white px-4 py-2"
        >
          弱点
        </button>
      </div>

      {deleteError && (
        <p role="alert" className="text-red-600">{deleteError}</p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded border bg-white p-6">
          <Image
            src={box.image}
            alt={box.name}
            width={320}
            height={320}
            className="mx-auto h-64 w-64 object-contain"
          />
          <p>分類：{box.category}</p>
          <div className="flex flex-wrap items-center gap-2">
            <span>タイプ：</span>
            {box.type.map((typeName) => {
              const typeId = TYPE_NAMES.indexOf(typeName) + 1;

              return (
                <span key={typeName} className="inline-flex items-center gap-1">
                  {typeId > 0 && (
                    <Image
                      src={`/type-icons/${typeId}.png`}
                      alt=""
                      width={24}
                      height={24}
                    />
                  )}
                  <span>{typeName}</span>
                </span>
              );
            })}
          </div>
          <p>高さ：{box.height} m</p>
          <p>重さ：{box.weight} kg</p>
        </div>

        <div className="space-y-3 rounded border bg-white p-6">
          {stats.map(([label, value]) => {
            const filled = Math.min(15, Math.ceil((value / 255) * 15));

            return (
              <div
                key={label}
                className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2"
              >
                <span>{label}</span>
                <div className="flex min-w-0 gap-1" aria-hidden="true">
                  {Array.from({ length: 15 }, (_, index) => (
                    <span
                      key={index}
                      className={`h-5 min-w-0 flex-1 rounded-full ${index < filled ? "bg-yellow-400" : "bg-slate-100"
                        }`}
                    />
                  ))}
                </div>
                <span className="text-right tabular-nums">{value}</span>
              </div>
            );
          })}
        </div>
      </div>

      <dialog
        ref={weaknessDialogRef}
        className="m-auto max-h-[80vh] w-full max-w-md overflow-y-auto rounded border bg-white p-6 shadow-xl backdrop:bg-black/50"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{box.name}の弱点</h2>
          <button
            type="button"
            onClick={() => weaknessDialogRef.current?.close()}
            className="rounded border px-3 py-1"
          >
            閉じる
          </button>
        </div>

        {weaknessError ? (
          <p role="alert">{weaknessError}</p>
        ) : weaknesses === null ? (
          <p>読み込み中...</p>
        ) : weaknesses.length === 0 ? (
          <p>倍率データがありません。</p>
        ) : (
          <ul className="space-y-2">
            {weaknesses.map((item) => (
              <li key={item.attackTypeId} className="flex items-center gap-3">
                <Image
                  src={`/type-icons/${item.attackTypeId}.png`}
                  alt=""
                  width={32}
                  height={32}
                />
                <span>{TYPE_NAMES[item.attackTypeId - 1]}</span>
                <strong className="ml-auto">{item.multiplier}倍</strong>
              </li>
            ))}
          </ul>
        )}
      </dialog>
    </section>
  );
}