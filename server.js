import express from "express";
import multer from "multer";
import OpenAI from "openai";

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    cb(null, ["image/png", "image/jpeg", "image/webp"].includes(file.mimetype));
  }
});

app.use(express.static("public"));

app.post("/api/analyze", upload.single("chart"), async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: "سەرەتا کلیلی API لە environment variables دابنێ." });
    }
    if (!req.file) {
      return res.status(400).json({ error: "تکایە وێنەی چارت باربکە." });
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const market = req.body.market || "نەزانراو";
    const timeframe = req.body.timeframe || "نەزانراو";
    const mime = req.file.mimetype;
    const base64 = req.file.buffer.toString("base64");

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [{
        role: "user",
        content: [
          {
            type: "input_text",
            text: `وێنەی چارتێکی بازرگانی شیکار بکە. بازاڕ: ${market}. تایمفرەیم: ${timeframe}.
تەنها ICT و SMC بەکاربهێنە؛ وەک market structure, BOS, CHoCH, liquidity sweep, order block, FVG, premium/discount.
بە کوردیی سۆرانی وەڵام بدە. ئەگەر وێنەکە ڕوون نییە یان نرخەکان ناخوێندرێنەوە، نرخ مەخەمڵێنە و بڵێ زانیاریی زیاتر پێویستە.
بە ڕوونی بڵێ: BUY، SELL، یان NO TRADE. ئەگەر سیگناڵی بەهێز نییە NO TRADE هەڵبژێرە.
ئەگەر دەتوانیت، ناوچەی چوونەژوورەوە، SL و TP1/TP2/TP3 بنووسە؛ بەڵام نرخێکی نادیار دروست مەکە.
هۆکاری شیکاری و ئەو مەرجانە بنووسە کە پێویستە پێش چوونە مامەڵە پشتڕاست بکرێنەوە.
ئەمە تەنها شیکاریی وێنەیە، دڵنیایی لە دەرئەنجام نییە.`
          },
          { type: "input_image", image_url: `data:${mime};base64,${base64}` }
        ]
      }]
    });

    res.json({ result: response.output_text || "نەتوانرا شیکارییەکە وەربگیرێت." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "هەڵەیەک ڕوویدا. کلیلی API و ڕێکخستنەکان بپشکنە." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server running on port ${port}`));
