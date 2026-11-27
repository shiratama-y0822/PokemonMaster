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
            <h2 className="text-xl font-bold">
              {party.partyName?.trim() || `パーティ${partyIndex + 1}`}
            </h2>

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
                        <Image
                          src={member.image}
                          alt={member.displayName}
                          width={80}
                          height={80}
                          className="h-20 w-20 object-contain"
                        />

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