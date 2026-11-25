"use client";

import { ApiError, apiRequest } from "@/lib/api";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type PokemonDetail = {
  pokemonId: number;
  name: string;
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

export default function PokedexDetailPage() {
  const { pokemonId } = useParams<{ pokemonId: string }>();
  const router = useRouter();
  const [pokemon, setPokemon] = useState<PokemonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const weaknessDialogRef = useRef<HTMLDialogElement>(null);
  const [weaknesses, setWeaknesses] = useState<Weakness[] | null>(null);
  const [weaknessError, setWeaknessError] = useState("");

  useEffect(() => {
    let active = true;

    apiRequest<PokemonDetail>(`/pokedex/${pokemonId}`)
      .then((result) => {
        if (active) setPokemon(result);
      })
      .catch((cause) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          router.replace("/login");
          return;
        }
        setError("詳細情報を取得できませんでした。");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pokemonId, router]);

  async function showWeaknesses() {
    setWeaknesses(null);
    setWeaknessError("");
    weaknessDialogRef.current?.showModal();

    try {
      const result = await apiRequest<Weakness[]>(
        `/${pokemonId}/weaknesses`
      );
      setWeaknesses(result ?? []);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        weaknessDialogRef.current?.close();
        router.replace("/login");
        return;
      }
      setWeaknessError("弱点を取得できませんでした。");
    }
  }

  if (loading) return <p>読み込み中...</p>;
  if (error) return <p role="alert">{error}</p>;
  if (!pokemon) return <p>ポケモンが見つかりませんでした。</p>;

  const stats = [
    ["HP", pokemon.baseStats.hp],
    ["こうげき", pokemon.baseStats.attack],
    ["ぼうぎょ", pokemon.baseStats.defense],
    ["とくこう", pokemon.baseStats.specialAttack],
    ["とくぼう", pokemon.baseStats.specialDefense],
    ["すばやさ", pokemon.baseStats.speed],
  ] as const;

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            No.{String(pokemon.pokemonId).padStart(4, "0")} {pokemon.name}
          </h1>
          <p className="mt-2 flex items-center gap-3 text-2xl font-semibold">
            {(pokemon.gender === 1 || pokemon.gender === 4) && (
              <span className="text-sky-700" aria-label="オス">♂</span>
            )}
            {(pokemon.gender === 2 || pokemon.gender === 4) && (
              <span className="text-pink-700" aria-label="メス">♀</span>
            )}
            {pokemon.gender === 3 && <span className="text-base">不明</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push(`/pokedex${window.location.search}`)}
          className="rounded border bg-white px-4 py-2"
        >
          戻る
        </button>

        <button
          type="button"
          onClick={() => void showWeaknesses()}
          className="rounded border bg-white px-4 py-2"
        >
          弱点
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded border bg-white p-6">
          <Image
            src={pokemon.image}
            alt={pokemon.name}
            width={320}
            height={320}
            className="mx-auto h-64 w-64 object-contain"
          />
          <p>分類：{pokemon.category}</p>
          <div className="flex flex-wrap items-center gap-2">
            <span>タイプ：</span>
            {pokemon.type.map((typeName) => {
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
          <p>高さ：{pokemon.height} m</p>
          <p>重さ：{pokemon.weight} kg</p>
        </div>

        <div className="space-y-3 rounded border bg-white p-6">
          {stats.map(([label, value]) => {
            const filled = Math.min(15, Math.ceil((value / 255) * 15));

            return (
              <div key={label} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2">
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
        className="m-auto w-full max-w-md rounded border bg-white p-6 shadow-xl backdrop:bg-black/50 max-h-[80vh] overflow-y-auto"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{pokemon.name}の弱点</h2>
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