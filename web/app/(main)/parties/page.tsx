"use client"

import Image from "next/image";
import { ApiError, apiRequest } from "@/lib/api";
import { routes } from "@/lib/navigation";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type PartyMember = {
  boxId: number;
  position: number;
  pokemonName: string;
  displayName: string;
  image: string;
  typeIds: number[];
};

type Party = {
  partyId: number;
  partyName: string;
  members: PartyMember[];
};

export default function PartiesPage() {
  const router = useRouter();
  const [parties, setParties] = useState<Party[] | null>(null);
  const [error, setError] = useState("");
  const [editingPartyId, setEditingPartyId] = useState<number | null>(null);
  const [partyNameDraft, setPartyNameDraft] = useState("");
  const [savingPartyName, setSavingPartyName] = useState(false);
  const [menuPosition, setMenuPosition] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    apiRequest<Party[]>("/parties")
      .then((result) => {
        if (active) {
          setParties(result ?? []);
        }
      })
      .catch((cause) => {
        if (!active) return;

        if (cause instanceof ApiError && cause.status === 401) {
          router.replace(routes.login);
          return;
        }

        setError("パーティを取得できませんでした。");
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleMemberAction(
    action: string,
    partyId: number,
    position: number,
  ) {
    setMenuPosition(null);

    if (action === "change") {
      router.push(
        routes.partyBoxSelect(partyId, position, "change"),
      );
      return;
    }

    if (action === "remove") {
      await apiRequest(
        `/parties/${partyId}/members/${position}`,
        {
          method: "DELETE",
        },
      );

      window.location.reload();
    }
  }

  async function handlePartyNameSave(partyId: number) {
    const partyName = partyNameDraft.trim();

    if (!partyName || savingPartyName) {
      return;
    }

    setSavingPartyName(true);
    setError("");

    try {
      const updatedParty = await apiRequest<Party>(
        `/parties/${partyId}`,
        {
          method: "PUT",
          body: JSON.stringify({ partyName }),
        },
      );

      setParties((current) =>
        current?.map((party) =>
          party.partyId === partyId ? updatedParty : party,
        ) ?? null,
      );

      setEditingPartyId(null);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        router.replace(routes.login);
        return;
      }

      setError("パーティ名の変更に失敗しました。");
    } finally {
      setSavingPartyName(false);
    }
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (parties === null) {
    return <p>読み込み中...</p>;
  }

  return (
    <section>
      <h1 className="text-2xl font-bold">パーティ一覧</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {parties.map((party, partyIndex) => (
          <article
            key={party.partyId}
            className="rounded border bg-white p-4"
          >
            {editingPartyId === party.partyId ? (
              <div className="flex items-center gap-2">
                <input
                  value={partyNameDraft}
                  onChange={(event) => setPartyNameDraft(event.target.value)}
                  maxLength={16}
                  className="min-w-0 flex-1 rounded border px-2 py-1 text-xl font-bold"
                />

                <button
                  type="button"
                  onClick={() => void handlePartyNameSave(party.partyId)}
                  disabled={savingPartyName}
                  className="rounded bg-slate-900 px-3 py-1 text-sm text-white disabled:opacity-50"
                >
                  保存
                </button>

                <button
                  type="button"
                  onClick={() => setEditingPartyId(null)}
                  className="rounded border px-3 py-1 text-sm"
                >
                  キャンセル
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold">
                  {party.partyName?.trim() || `パーティ${partyIndex + 1}`}
                </h2>

                <button
                  type="button"
                  onClick={() => {
                    setEditingPartyId(party.partyId);
                    setPartyNameDraft(
                      party.partyName?.trim() || `パーティ${partyIndex + 1}`,
                    );
                  }}
                  className="rounded border px-3 py-1 text-sm"
                >
                  編集
                </button>
              </div>
            )}

            <div className="mt-4 grid grid-cols-3 gap-3">
              {Array.from({ length: 6 }, (_, index) => {
                const position = index + 1;
                const member = party.members.find(
                  (item) => item.position === position,
                );

                return (
                  <div
                    key={position}
                    className="flex min-h-40 flex-col items-center justify-center rounded border p-2"
                  >
                    {member ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setMenuPosition(`${party.partyId}-${position}`)
                          }
                          className="rounded hover:bg-slate-100"
                        >
                          <Image
                            src={member.image}
                            alt={member.displayName}
                            width={80}
                            height={80}
                            className="h-20 w-20 object-contain"
                          />
                        </button>

                        {menuPosition === `${party.partyId}-${position}` && (
                          <select
                            defaultValue=""
                            onChange={(event) =>
                              void handleMemberAction(
                                event.target.value,
                                party.partyId,
                                position,
                              )
                            }
                            className="mt-2 rounded border px-2 py-1 text-sm"
                          >
                            <option value="" disabled>
                              操作を選択
                            </option>
                            <option value="remove">はずす</option>
                            <option value="change">変更する</option>
                          </select>
                        )}

                        <p className="mt-2 text-center text-sm font-medium">
                          {member.displayName}
                        </p>

                        <div className="mt-1 flex items-center gap-1">
                          {member.typeIds.map((typeId) => (
                            <Image
                              key={typeId}
                              src={`/type-icons/${typeId}.png`}
                              alt=""
                              width={24}
                              height={24}
                            />
                          ))}
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          router.push(
                            routes.partyBoxSelect(
                              party.partyId,
                              position,
                              "add",
                            ),
                          );
                        }}
                        className="flex h-20 w-20 items-center justify-center rounded border text-3xl"
                      >
                        ＋
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}