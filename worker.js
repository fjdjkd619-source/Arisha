const base = 'https://fjdjkd619-source.github.io/Arisha/';
const choices = [
  { id: 'rose', title: 'Роза', url: base + 'rose.html', keywords: ['роза','роз','rose','цветок'] },
  { id: 'heart', title: 'Сердце', url: base, keywords: ['сердце','серд','heart'] }
];
const html = `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Настройка бота</title><style>body{background:#101010;color:#eee;font:16px system-ui;max-width:480px;margin:50px auto;padding:20px}input,button{box-sizing:border-box;font:inherit;width:100%;margin:12px 0;padding:12px;border-radius:8px}button{background:#b91b49;color:white;border:0}</style><h2>Подключение Telegram-бота</h2><p>Введи секрет WEBHOOK_SECRET из настроек Worker. Токен бота здесь не нужен.</p><form method="post" action="/setup"><input name="secret" type="password" required autocomplete="off" placeholder="WEBHOOK_SECRET"><button>Подключить бота</button></form></html>`;
const json = (body, status = 200) => Response.json(body, {status, headers: {'Cache-Control':'no-store'}});
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/' || url.pathname === '/setup') {
      if (request.method === 'GET') return new Response(html, {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
      if (request.method !== 'POST') return json({error:'Method not allowed'},405);
      if (!env.BOT_TOKEN || !/^[A-Za-z0-9_-]{20,128}$/.test(env.WEBHOOK_SECRET || '')) return json({error:'Настрой BOT_TOKEN и WEBHOOK_SECRET (20–128 букв, цифр, _ или -).'},503);
      const form = await request.formData();
      if (form.get('secret') !== env.WEBHOOK_SECRET) return json({error:'Неверный секрет'},403);
      const reply = await fetch('https://api.telegram.org/bot'+env.BOT_TOKEN+'/setWebhook', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({url:url.origin+'/webhook', secret_token:env.WEBHOOK_SECRET, allowed_updates:['inline_query'], drop_pending_updates:false})
      });
      const data = await reply.json();
      return json({ok:data.ok, message:data.ok?'Бот подключён. Введи @имя_бота роза или @имя_бота сердце в чате.':data.description},data.ok?200:502);
    }
    if (url.pathname !== '/webhook' || request.method !== 'POST') return new Response('Not found',{status:404});
    if (!env.WEBHOOK_SECRET || request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return json({error:'Forbidden'},403);
    let update; try { update = await request.json(); } catch { return json({error:'Invalid JSON'},400); }
    if (!update.inline_query) return json({ok:true});
    const q = (update.inline_query.query || '').trim().toLowerCase();
    const matching = choices.filter(c => c.keywords.some(k=>q.includes(k)));
    const results = (matching.length ? matching : choices).map(c=>({
      type:'article', id:c.id, title:c.title, description:'Тут что-то важное',
      input_message_content:{message_text:'Тут что-то важное'},
      reply_markup:{inline_keyboard:[[{text:'Открыть',url:c.url}]]}
    }));
    return json({method:'answerInlineQuery',inline_query_id:update.inline_query.id,results,cache_time:0,is_personal:true});
  }
};
