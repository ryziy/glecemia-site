// Обрабатывает кнопки под заказом: «📄 Накладная ✅» и «✅ Отправлено» (и их отмену).
// Нужны переменные BOT_TOKEN, CHAT_ID и WEBHOOK_SECRET в Vercel.
const INV = "📄 НАКЛАДНАЯ СОЗДАНА";
const SENT = "✅ ОТПРАВЛЕНО";
const START = "Новый заказ GLEKEMIA";
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  if (!process.env.WEBHOOK_SECRET ||
      req.headers["x-telegram-bot-api-secret-token"] !== process.env.WEBHOOK_SECRET) {
    return res.status(403).end();
  }
  const cq = req.body && req.body.callback_query;
  if (!cq || !cq.message || String(cq.message.chat.id) !== String(process.env.CHAT_ID)) {
    return res.status(200).json({ ok: true });
  }
  const call = (method, body) =>
    fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
  try {
    const old = cq.message.text || "";
    let inv = old.includes(INV);
    let sent = old.includes(SENT);
    const i = old.indexOf(START);
    const base = i >= 0 ? old.slice(i) : old;
    const d = { sent: "sent_on", unsent: "sent_off" }[cq.data] || cq.data; // старые сообщения
    if (d === "inv_on") inv = true;
    if (d === "inv_off") inv = false;
    if (d === "sent_on") sent = true;
    if (d === "sent_off") sent = false;
    const head = [inv && INV, sent && SENT].filter(Boolean);
    const text = (head.length ? head.join("\n") + "\n\n" : "🆕 ") + base;
    await call("answerCallbackQuery", { callback_query_id: cq.id });
    await call("editMessageText", {
      chat_id: cq.message.chat.id,
      message_id: cq.message.message_id,
      text,
      reply_markup: { inline_keyboard: [
        [inv ? { text: "↩️ Отменить накладную", callback_data: "inv_off" }
             : { text: "📄 Накладная ✅", callback_data: "inv_on" }],
        [sent ? { text: "↩️ Отменить отметку", callback_data: "sent_off" }
              : { text: "✅ Отправлено", callback_data: "sent_on" }]
      ] }
    });
  } catch (e) {}
  return res.status(200).json({ ok: true });
};
