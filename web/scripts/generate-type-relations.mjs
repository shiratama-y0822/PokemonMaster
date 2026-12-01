import { writeFile } from "node:fs/promises";

const names = [
  "ノーマル", "くさ", "ほのお", "みず", "でんき", "むし",
  "ひこう", "いわ", "どく", "じめん", "こおり", "かくとう",
  "エスパー", "ゴースト", "ドラゴン", "あく", "はがね", "フェアリー",
];

const colors = [
  "#9399a5", "#65a83b", "#eb7042", "#5b9bd5", "#e6bd35", "#91a634",
  "#8c9cd2", "#ae9361", "#9e6aa8", "#c8a95f", "#6bb8d2", "#c65359",
  "#dc6d91", "#74658d", "#6171ad", "#655e5b", "#79a9b8", "#ca91bd",
];

const response = await fetch("http://localhost:8080/api/typeaisyou");
if (!response.ok) {
  throw new Error(`相性データを取得できません: ${response.status}`);
}

const relations = await response.json();
if (!Array.isArray(relations)) {
  throw new Error("APIの応答が配列ではありません");
}

const multipliers = new Map();

for (const item of relations) {
  const attack = Number(item.attackTypeId);
  const defence = Number(item.defenceTypeId);
  const multiplier = Number(item.multiplier);
  const key = `${attack}-${defence}`;

  if (
    !Number.isInteger(attack) || attack < 1 || attack > 18 ||
    !Number.isInteger(defence) || defence < 1 || defence > 18 ||
    ![0, 0.5, 1, 2].includes(multiplier)
  ) {
    throw new Error(`不正なデータ: ${JSON.stringify(item)}`);
  }
  if (multipliers.has(key)) {
    throw new Error(`相性データが重複しています: ${key}`);
  }

  multipliers.set(key, multiplier);
}

if (multipliers.size !== 18 * 18) {
  throw new Error(`相性データが不足しています: ${multipliers.size}/324件`);
}

const left = 120;
const top = 110;
const cellWidth = 52;
const cellHeight = 46;
const width = left + 18 * cellWidth;
const height = top + 18 * cellHeight + 66;
const parts = [];

parts.push(
  `<svg xmlns="http://www.w3.org/2000/svg" ` +
  `width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
  `<rect width="${width}" height="${height}" fill="white"/>`,
  `<rect width="${left}" height="${top}" fill="#f1f5f9" stroke="#94a3b8"/>`,
  `<line x1="0" y1="0" x2="${left}" y2="${top}" stroke="#64748b" stroke-width="1.5"/>`,
  `<text x="82" y="34" text-anchor="middle" font-size="18" font-weight="bold" fill="#0f172a">防御</text>`,
  `<text x="30" y="88" text-anchor="middle" font-size="18" font-weight="bold" fill="#0f172a">攻撃</text>`,
);

for (let index = 0; index < 18; index++) {
  const x = left + index * cellWidth;
  const y = top + index * cellHeight;
  const labelColor = index === 4 ? "#1f2937" : "white";

  // 上側：防御タイプ
  parts.push(
    `<rect x="${x}" y="0" width="${cellWidth}" height="${top}" ` +
    `fill="${colors[index]}"/>`,
    `<text x="${x + cellWidth / 2}" y="${top / 2}" ` +
    `style="writing-mode: vertical-rl; text-orientation: upright" ` +
    `text-anchor="middle" dominant-baseline="middle" ` +
    `font-size="15" font-weight="bold" fill="${labelColor}">` +
    `${names[index]}</text>`,
  );

  // 左側：攻撃タイプ
  parts.push(
    `<rect x="0" y="${y}" width="${left}" height="${cellHeight}" ` +
    `fill="${colors[index]}"/>`,
    `<text x="10" y="${y + 29}" font-size="15" ` +
    `font-weight="bold" fill="${labelColor}">${names[index]}</text>`,
  );
}

for (let attack = 1; attack <= 18; attack++) {
  for (let defence = 1; defence <= 18; defence++) {
    const value = multipliers.get(`${attack}-${defence}`);
    const x = left + (defence - 1) * cellWidth;
    const y = top + (attack - 1) * cellHeight;
    const symbol = value === 2 ? "◎" : value === 0.5 ? "▲" : value === 0 ? "×" : "";
    const color = value === 2 ? "#ef476f" : value === 0.5 ? "#59a8dc" : "#64748b";

    parts.push(
      `<rect x="${x}" y="${y}" width="${cellWidth}" height="${cellHeight}" ` +
      `fill="white" stroke="#d8dee6"/>`,
    );

    if (symbol) {
      parts.push(
        `<text x="${x + cellWidth / 2}" y="${y + 31}" ` +
        `text-anchor="middle" font-size="24" font-weight="bold" ` +
        `fill="${color}">${symbol}</text>`,
      );
    }
  }
}

parts.push(
  `<text x="16" y="${height - 23}" font-size="15">` +
  `<tspan fill="#ef476f" font-size="21">◎</tspan> … 効果はばつぐん！</text>`,
  `<text x="275" y="${height - 23}" font-size="15">` +
  `<tspan fill="#59a8dc" font-size="21">▲</tspan> … 効果はいまひとつ</text>`,
  `<text x="540" y="${height - 23}" font-size="15">` +
  `<tspan fill="#64748b" font-size="21">×</tspan> … 効果がない</text>`,
  `<text x="720" y="${height - 23}" font-size="15">` +
  `アイコンなし … 効果あり（通常の効果）</text>`,
  `</svg>`,
);

await writeFile(
  new URL("../public/type-relations.svg", import.meta.url),
  parts.join("\n"),
  "utf8",
);

console.log("public/type-relations.svg を作成しました");