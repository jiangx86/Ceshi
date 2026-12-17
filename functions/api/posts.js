const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  }
});

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "缺少 D1 绑定 DB" }, 500);

  if (request.method === "GET") {
    const result = await env.DB.prepare(
      "SELECT id, name, message, created_at FROM posts ORDER BY created_at DESC LIMIT 100"
    ).all();
    return json({ posts: result.results });
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); }
    catch { return json({ error: "请求内容不是有效 JSON" }, 400); }

    const name = String(body.name || "匿名来客").trim().slice(0, 24) || "匿名来客";
    const message = String(body.message || "").trim().slice(0, 1000);
    if (!message) return json({ error: "留言不能为空" }, 400);

    const id = crypto.randomUUID();
    const created_at = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO posts (id, name, message, created_at) VALUES (?, ?, ?, ?)"
    ).bind(id, name, message, created_at).run();

    return json({ ok: true, id });
  }

  return new Response("Method Not Allowed", {
    status: 405,
    headers: { Allow: "GET, POST" }
  });
}
