/* トレひろ – 設定の既定値と共通ユーティリティ（content script / popup 共用） */

const TWC_DEFAULTS = {
  enabled: true,
  cardWidth: 95, // カード幅（ウィンドウ幅に対する %）
  descRatio: 40, // 左カラム＝説明欄の割合（%）。残りがコメント欄。
  colorCards: true, // ボードのカードをラベル色で塗るか
  colorStrength: 45, // 背景に重ねるラベル色の濃さ（%）
  colorVibrancy: 100, // ラベル色の鮮やかさ（%）
  colorBrightness: 100, // ラベル色の明るさ（%）
  cardTransparency: 0, // カードの背景の透明度（%）。0 で Trello 標準のまま
  autoButtons: true, // カード詳細の下部に自動化（カードボタン）を常に並べるか
  autoButtonsBoards: [], // autoButtons が OFF でも自動化ボタンを並べるボード [{ id: shortLink, name }]
  listIds: true, // ボードの各リストの見出しにリストIDを出すか
  cardHistory: true, // カード詳細のヘッダーに変更履歴（JSON）を開くボタンを置くか
  disableShortcutC: false, // ショートカット「c」（カードのアーカイブ）を無効化するか
};

const TWC_LIMITS = {
  cardWidth: { min: 40, max: 100 },
  descRatio: { min: 15, max: 90 },
  colorStrength: { min: 5, max: 100 },
  colorVibrancy: { min: 0, max: 200 },
  colorBrightness: { min: 50, max: 150 },
  cardTransparency: { min: 0, max: 100 },
};

function twcClamp(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** ボードの一覧を検証する。id は URL の /b/<shortLink>/ の部分。 */
function twcNormalizeBoards(boards) {
  if (!Array.isArray(boards)) return [];
  const seen = new Set();
  const result = [];
  for (const b of boards) {
    const id = b && typeof b.id === "string" ? b.id : "";
    if (!/^[A-Za-z0-9]{1,24}$/.test(id) || seen.has(id)) continue;
    seen.add(id);
    result.push({ id, name: typeof b.name === "string" ? b.name.slice(0, 200) : "" });
  }
  return result;
}

/** 保存値を検証して、必ず有効な設定オブジェクトを返す。 */
function twcNormalize(stored) {
  const s = stored || {};
  return {
    enabled: s.enabled !== false,
    cardWidth: twcClamp(
      s.cardWidth,
      TWC_LIMITS.cardWidth.min,
      TWC_LIMITS.cardWidth.max,
      TWC_DEFAULTS.cardWidth
    ),
    descRatio: twcClamp(
      s.descRatio,
      TWC_LIMITS.descRatio.min,
      TWC_LIMITS.descRatio.max,
      TWC_DEFAULTS.descRatio
    ),
    colorCards: s.colorCards !== false,
    colorStrength: twcClamp(
      s.colorStrength,
      TWC_LIMITS.colorStrength.min,
      TWC_LIMITS.colorStrength.max,
      TWC_DEFAULTS.colorStrength
    ),
    colorVibrancy: twcClamp(
      s.colorVibrancy,
      TWC_LIMITS.colorVibrancy.min,
      TWC_LIMITS.colorVibrancy.max,
      TWC_DEFAULTS.colorVibrancy
    ),
    colorBrightness: twcClamp(
      s.colorBrightness,
      TWC_LIMITS.colorBrightness.min,
      TWC_LIMITS.colorBrightness.max,
      TWC_DEFAULTS.colorBrightness
    ),
    cardTransparency: twcClamp(
      s.cardTransparency,
      TWC_LIMITS.cardTransparency.min,
      TWC_LIMITS.cardTransparency.max,
      TWC_DEFAULTS.cardTransparency
    ),
    autoButtons: s.autoButtons !== false,
    autoButtonsBoards: twcNormalizeBoards(s.autoButtonsBoards),
    listIds: s.listIds !== false,
    cardHistory: s.cardHistory !== false,
    disableShortcutC: s.disableShortcutC === true,
  };
}

/** 文字列をクリップボードにコピーし、できたかどうかを返す。 */
async function twcCopyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API が使えない環境では、クリック中のユーザー操作でコピーする。
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } finally {
      field.remove();
    }
    return copied;
  }
}
