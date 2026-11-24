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
        <h1 className="text-2xl font-bold">
          No.{String(pokemon.pokemonId).padStart(4, "0")} {pokemon.name}
        </h1>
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
          <p>タイプ：{pokemon.type.join("・")}</p>
          <p>高さ：{pokemon.height} m</p>
          <p>重さ：{pokemon.weight} kg</p>
          <p>
            性別：
            {pokemon.gender === 1 ? "オスのみ" :
              pokemon.gender === 2 ? "メスのみ" :
                pokemon.gender === 4 ? "オス・メス" : "不明"}
          </p>
        </div>

        <div className="space-y-3 rounded border bg-white p-6">
          {stats.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2">
              <span>{label}</span>
              <div className="h-3 rounded bg-slate-100">
                <div
                  className="h-3 rounded bg-yellow-400"
                  style={{ width: `${Math.min(100, (value / 255) * 100)}%` }}
                />
              </div>
              <span className="text-right">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <dialog
        ref={weaknessDialogRef}
        className="m-auto w-full max-w-md rounded border bg-white p-6 shadow-xl backdrop:bg-black/50"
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
        ) : weaknesses.filter((item) => item.multiplier > 1).length === 0 ? (
          <p>弱点はありません。</p>
        ) : (
          <ul className="space-y-2">
            {weaknesses
              .filter((item) => item.multiplier > 1)
              .map((item) => (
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