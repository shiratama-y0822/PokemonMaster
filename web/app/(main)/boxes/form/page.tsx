"use client";

import { ApiError, apiRequest } from "@/lib/api";
import { routes } from "@/lib/navigation";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";

type PokemonOption = {
  pokemonId: number;
  name: string;
  image: string;
  gender: number;
};

type ExistingBox = {
  boxId: number;
  pokemonId: number;
  name: string;
  nickname: string;
  gender: number;
};

export default function BoxFormPage() {
  const router = useRouter();

  return (
    <Suspense fallback={<p>読み込み中...</p>}>
      <BoxFormContent key={router.bfcacheId} />
    </Suspense>
  );
}

function BoxFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editBoxId = searchParams.get("boxId");
  const isEdit = editBoxId !== null;
  const validEditId =
    editBoxId === null ||
    (/^[1-9]\d*$/.test(editBoxId) &&
      Number.isSafeInteger(Number(editBoxId)));

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [pokemonOptions, setPokemonOptions] = useState<PokemonOption[]>([]);
  const [pokemonSearch, setPokemonSearch] = useState("");
  const [selectedPokemonId, setSelectedPokemonId] = useState("");
  const [selectedGender, setSelectedGender] = useState("");
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [editData, setEditData] = useState<ExistingBox | null>(null);
  const [editError, setEditError] = useState("");

  useEffect(() => {
    let active = true;

    apiRequest<PokemonOption[]>("/pokedex")
      .then((result) => {
        if (active) setPokemonOptions(result ?? []);
      })
      .catch((cause) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          router.replace(routes.login);
          return;
        }
        setOptionsError("ポケモンの候補を取得できませんでした。");
      })
      .finally(() => {
        if (active) setOptionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (editBoxId === null || !validEditId) return;

    let active = true;

    apiRequest<ExistingBox>(`/boxes/${editBoxId}`)
      .then((result) => {
        if (!active) return;
        if (!result) {
          setEditError("変更するポケモンが見つかりません。");
          return;
        }
        setEditData(result);
        setSelectedPokemonId(String(result.pokemonId));
        setSelectedGender(String(result.gender));
      })
      .catch((cause) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          router.replace(routes.login);
          return;
        }
        setEditError("変更するポケモンを取得できませんでした。");
      });

    return () => {
      active = false;
    };
  }, [editBoxId, validEditId, router]);

  const keyword = pokemonSearch.trim().toLocaleLowerCase();
  const filteredPokemon = keyword
    ? pokemonOptions.filter((item) => {
      const number = String(item.pokemonId);
      const paddedNumber = number.padStart(4, "0");
      return (
        number.includes(keyword) ||
        paddedNumber.includes(keyword) ||
        item.name.toLocaleLowerCase().includes(keyword)
      );
    })
    : pokemonOptions;

  const selectedPokemon = pokemonOptions.find(
    (item) => String(item.pokemonId) === selectedPokemonId,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || (isEdit && (!validEditId || !editData))) return;

    const form = new FormData(event.currentTarget);
    const pokemonId = Number(selectedPokemonId);
    const nickname = String(form.get("nickname") ?? "").trim();
    const gender = Number(form.get("gender"));

    setMessage("");
    setSaving(true);

    try {
      await apiRequest<{ boxId: number }>(
        isEdit ? `/boxes/${editBoxId}` : "/boxes",
        {
          method: isEdit ? "PATCH" : "POST",
          body: JSON.stringify({
            pokemonId,
            nickname: nickname || null,
            gender,
          }),
        },
      );
      router.push(
        isEdit && editData
          ? routes.boxDetail(editData.boxId)
          : routes.boxes,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        router.replace(routes.login);
        return;
      }
      setMessage(
        cause instanceof ApiError && cause.status === 400
          ? "ポケモン・ニックネーム・性別を確認してください。"
          : "保存できませんでした。もう一度お試しください。",
      );
    } finally {
      setSaving(false);
    }
  }

  if (isEdit && !validEditId) {
    return <p role="alert">変更対象のIDが正しくありません。</p>;
  }
  if (editError) return <p role="alert">{editError}</p>;
  if (isEdit && !editData) return <p>読み込み中...</p>;

  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold">
        {isEdit ? "ポケモンを変更" : "ポケモンを追加"}
      </h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="space-y-3">
          <label className="block font-medium">
            図鑑番号またはポケモン名で絞り込み
            <input
              type="text"
              value={pokemonSearch}
              onChange={(event) => {
                setPokemonSearch(event.target.value);
                setSelectedPokemonId("");
                setSelectedGender("");
              }}
              placeholder="例：25、ピカ"
              className="mt-2 block w-full rounded border bg-white p-3"
            />
          </label>

          <label className="block font-medium">
            ポケモンを選択
            <select
              name="pokemonId"
              required
              value={selectedPokemonId}
              onChange={(event) => {
                setSelectedPokemonId(event.target.value);
                setSelectedGender("");
              }}
              disabled={optionsLoading || Boolean(optionsError)}
              className="mt-2 block w-full rounded border bg-white p-3"
            >
              <option value="" disabled>
                {optionsLoading ? "読み込み中..." : "選択してください"}
              </option>
              {filteredPokemon.map((item) => (
                <option key={item.pokemonId} value={item.pokemonId}>
                  No.{String(item.pokemonId).padStart(4, "0")} {item.name}
                </option>
              ))}
            </select>
          </label>

          {optionsError && (
            <p role="alert" className="text-red-600">{optionsError}</p>
          )}
          {!optionsLoading && !optionsError && filteredPokemon.length === 0 && (
            <p>該当するポケモンはありません。</p>
          )}
        </div>

        <label className="block font-medium">
          ニックネーム（任意・6文字以内）
          <input
            name="nickname"
            type="text"
            maxLength={6}
            defaultValue={
              editData && editData.nickname !== editData.name
                ? editData.nickname
                : ""
            }
            className="mt-2 block w-full rounded border bg-white p-3"
          />
        </label>

        <label className="block font-medium">
          性別
          <select
            name="gender"
            required
            value={selectedGender}
            onChange={(event) => setSelectedGender(event.target.value)}
            disabled={!selectedPokemon}
            className="mt-2 block w-full rounded border bg-white p-3"
          >
            <option value="" disabled>選択してください</option>
            {(selectedPokemon?.gender === 1 ||
              selectedPokemon?.gender === 4) && (
                <option value="1">オス</option>
              )}
            {(selectedPokemon?.gender === 2 ||
              selectedPokemon?.gender === 4) && (
                <option value="2">メス</option>
              )}
            {selectedPokemon?.gender === 3 && (
              <option value="3">性別不明</option>
            )}
          </select>
        </label>

        {message && <p role="alert" className="text-red-600">{message}</p>}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={
              saving ||
              optionsLoading ||
              Boolean(optionsError) ||
              !selectedPokemon
            }
            className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {saving ? "保存中..." : "保存"}
          </button>
          <Link
            href={
              isEdit && editData
                ? routes.boxDetail(editData.boxId)
                : routes.boxes
            }
            className="rounded border bg-white px-4 py-2"
          >
            戻る
          </Link>
        </div>
      </form>
    </section>
  );
}