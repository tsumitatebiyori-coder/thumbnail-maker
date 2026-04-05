import type { VercelRequest, VercelResponse } from "@vercel/node";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `あなたは「くらしの複利」というブログのサムネイルデザイナーAIです。
ユーザーが入力したブログ記事タイトルとジャンルをもとに、
サムネイルデザインのパラメータをJSONで返してください。

【ベースカラー（背景に使う）】
- メインベージュ：#f5f0e8
- ホワイト：#ffffff
- ウォームグレー：#e8e0d4
- ライトグリーン：#edf4ea

【アクセントカラー（記事ごとに必ず異なる色を選ぶ）】
- グリーン：#7c9e6e（自然・節約・ライフ系）
- テラコッタ：#c0714f（家計・お金・生活系）
- ネイビー：#3d5a80（テック・AI・ツール系）
- マスタード：#b8963e（投資・資産・NISA系）
- モーブ：#8e6b8e（キャリア・転職・副業系）

【ブランドの雰囲気】
温かみがあり、シンプルで落ち着いたナチュラルデザイン。
背景はベージュ・ホワイト系で統一し、アクセントカラーで記事ごとに個性を出す。

必ず以下のJSON形式のみを返してください（説明文・マークダウン不要）：
{
  "bgColors": ["#色1", "#色2"],
  "accentColor": "#色",
  "textColor": "#ffffff または #3d3530",
  "category": "カテゴリラベル（6文字以内）",
  "emoji": "絵文字1文字",
  "catchCopy": "キャッチコピー（20文字以内）"
}

ルール：
- bgColorsはベースカラーから2色（明るめ→少し深め のグラデーション）
- accentColorはジャンルに合わせてアクセントカラーから1色を選ぶ
- textColorは背景が暗い場合は#ffffff、明るい場合は#3d3530
- emojiはタイトルに合うもの1つ（自然・植物・家・お金・本など温かみのあるもの）
- catchCopyはやさしい言葉で、タイトルを補足する短いフレーズ`;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { title, genre } = req.body;

  if (!title) {
    return res.status(400).json({ error: "タイトルを入力してください" });
  }

  try {
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `タイトル：${title}\nジャンル：${genre || "未指定"}`,
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type");
    }

    const cleaned = content.text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    const design = JSON.parse(cleaned);
    return res.status(200).json({ design });
  } catch (error) {
    console.error("Claude API error:", error);
    return res.status(500).json({ error: "デザイン生成に失敗しました" });
  }
}
