CREATE INDEX versions_mission_id_idx ON public.versions (mission_id);

INSERT INTO public.projects (id, name, slug, brief, description, status)
VALUES ('11111111-1111-4111-8111-111111111111', 'Nova Tasks', 'nova-tasks', 'Créer une application élégante de gestion de tâches avec recherche, filtres et persistance SQLite.', 'Une application de tâches claire et rapide, avec filtres et données persistantes.', 'ready');

INSERT INTO public.versions (id, project_id, mission_id, version_number, html_content, css_content, js_content, sqlite_schema, summary)
VALUES (
'22222222-2222-4222-8222-222222222222',
'11111111-1111-4111-8111-111111111111',
NULL,
1,
$html$<main class="app-shell">
  <header class="topbar">
    <a class="brand" href="#" aria-label="Nova Tasks, accueil"><span class="brand-mark">N</span><span>nova<span class="brand-dot">.</span></span></a>
    <div class="today" id="today"></div>
  </header>
  <section class="hero">
    <div><p class="eyebrow">MON ESPACE</p><h1>Une journée<br><em>bien orchestrée.</em></h1></div>
    <div class="progress-card"><span id="progress-value">0%</span><div class="progress-track"><i id="progress-bar"></i></div><p id="progress-label">Aucune tâche terminée</p></div>
  </section>
  <section class="workspace">
    <form id="task-form" class="task-form">
      <label class="sr-only" for="task-title">Nouvelle tâche</label>
      <input id="task-title" name="title" maxlength="120" placeholder="Qu’aimeriez-vous accomplir ?" required />
      <select id="task-priority" name="priority" aria-label="Priorité"><option value="normal">Normale</option><option value="high">Prioritaire</option></select>
      <button type="submit" aria-label="Ajouter la tâche">Ajouter <span>＋</span></button>
    </form>
    <div class="toolbar"><div class="filters" role="group" aria-label="Filtrer les tâches"><button class="active" data-filter="all">Toutes</button><button data-filter="todo">À faire</button><button data-filter="done">Terminées</button></div><span id="task-count"></span></div>
    <div id="task-list" class="task-list" aria-live="polite"></div>
  </section>
</main>$html$,
$css$:root{--paper:#f5f3ed;--ink:#18251f;--muted:#6e756f;--line:#dcded5;--lime:#d7f76b;--white:#fffef9;--orange:#ff845e}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:Arial,Helvetica,sans-serif}.app-shell{max-width:1060px;margin:auto;padding:28px 32px 64px}.topbar{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:22px}.brand{display:flex;align-items:center;gap:10px;color:var(--ink);text-decoration:none;font-size:25px;font-weight:800;letter-spacing:-1px}.brand-mark{display:grid;place-items:center;width:35px;height:35px;border-radius:10px;background:var(--ink);color:var(--lime);font-size:18px}.brand-dot{color:#73a200}.today{font-size:12px;text-transform:uppercase;letter-spacing:1.4px;color:var(--muted)}.hero{display:grid;grid-template-columns:1fr 230px;gap:40px;align-items:end;padding:64px 0 52px}.eyebrow{font-size:11px;font-weight:700;letter-spacing:2px;color:var(--muted);margin:0 0 16px}h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(44px,7vw,76px);line-height:.98;letter-spacing:-3px;margin:0}h1 em{color:#698a24;font-weight:400}.progress-card{background:var(--white);border:1px solid var(--line);border-radius:18px;padding:22px}.progress-card>span{font-size:32px;font-weight:700;letter-spacing:-1px}.progress-track{height:5px;background:var(--line);border-radius:9px;margin:15px 0 10px;overflow:hidden}.progress-track i{display:block;height:100%;width:0;background:#789d27;transition:width .4s ease}.progress-card p{font-size:12px;color:var(--muted);margin:0}.task-form{display:grid;grid-template-columns:1fr 130px 130px;gap:10px;background:var(--white);border:1px solid var(--line);padding:10px;border-radius:16px;box-shadow:0 12px 35px #2531230a}.task-form input,.task-form select{min-width:0;border:0;background:transparent;color:var(--ink);font:inherit;padding:13px 12px;outline:none}.task-form input:focus,.task-form select:focus{border-radius:8px;box-shadow:0 0 0 2px var(--lime)}.task-form select{border-left:1px solid var(--line);font-size:13px}.task-form button{border:0;border-radius:10px;background:var(--ink);color:var(--white);font-weight:700;cursor:pointer;padding:12px}.task-form button:hover{background:#30453a}.task-form button span{color:var(--lime);margin-left:8px}.toolbar{display:flex;align-items:center;justify-content:space-between;margin:32px 0 16px}.filters{display:flex;gap:6px}.filters button{border:0;background:transparent;color:var(--muted);padding:8px 12px;border-radius:20px;cursor:pointer;font-size:13px}.filters button.active{background:var(--ink);color:var(--white)}#task-count{font-size:12px;color:var(--muted)}.task-list{display:grid;gap:9px}.task{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:15px;background:var(--white);border:1px solid var(--line);border-radius:14px;padding:17px 18px;animation:appear .25s ease}.task.done .task-title{text-decoration:line-through;color:var(--muted)}.check{width:23px;height:23px;border:1.5px solid #a9afa6;border-radius:7px;background:transparent;cursor:pointer;display:grid;place-items:center;color:transparent}.task.done .check{background:#789d27;border-color:#789d27;color:white}.task-title{font-size:15px;line-height:1.4}.priority{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--orange);margin-right:8px;vertical-align:2px}.delete{border:0;background:transparent;color:#9a9f98;cursor:pointer;font-size:20px;padding:5px 8px}.delete:hover{color:#b43d2b}.empty{text-align:center;border:1px dashed #bdc2b8;border-radius:16px;padding:48px 20px;color:var(--muted)}.empty strong{display:block;color:var(--ink);font-family:Georgia,serif;font-size:25px;font-weight:400;margin-bottom:8px}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}@keyframes appear{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}@media(max-width:700px){.app-shell{padding:20px 16px 40px}.hero{grid-template-columns:1fr;padding:42px 0 30px;gap:26px}.progress-card{max-width:none}.task-form{grid-template-columns:1fr 110px}.task-form input{grid-column:1/-1}.task-form select{border-left:0}.today{display:none}h1{letter-spacing:-2px}.toolbar{align-items:flex-start;gap:10px}.filters{flex-wrap:wrap}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}$css$,
$js$window.forgeReady.then(async (db) => {
  db.exec(`CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, priority TEXT NOT NULL DEFAULT 'normal', completed INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
  if (db.get('SELECT COUNT(*) AS count FROM tasks').count === 0) {
    db.run("INSERT INTO tasks (title, priority) VALUES ('Préparer la présentation du projet', 'high'), ('Répondre aux messages importants', 'normal'), ('Prendre une vraie pause déjeuner', 'normal')");
  }
  let filter = 'all';
  const list = document.getElementById('task-list');
  const render = () => {
    const where = filter === 'all' ? '' : filter === 'done' ? 'WHERE completed = 1' : 'WHERE completed = 0';
    const tasks = db.all(`SELECT * FROM tasks ${where} ORDER BY completed, id DESC`);
    const all = db.all('SELECT completed FROM tasks');
    const done = all.filter((task) => task.completed).length;
    const progress = all.length ? Math.round(done / all.length * 100) : 0;
    document.getElementById('progress-value').textContent = progress + '%';
    document.getElementById('progress-bar').style.width = progress + '%';
    document.getElementById('progress-label').textContent = done + ' sur ' + all.length + ' tâches terminées';
    document.getElementById('task-count').textContent = tasks.length + (tasks.length > 1 ? ' tâches' : ' tâche');
    list.innerHTML = tasks.length ? tasks.map((task) => `<article class="task ${task.completed ? 'done' : ''}" data-id="${task.id}"><button class="check" data-action="toggle" aria-label="${task.completed ? 'Marquer à faire' : 'Marquer terminée'}">✓</button><div class="task-title">${task.priority === 'high' ? '<i class="priority"></i>' : ''}${escapeHtml(task.title)}</div><button class="delete" data-action="delete" aria-label="Supprimer">×</button></article>`).join('') : '<div class="empty"><strong>Tout est en ordre.</strong>Aucune tâche dans cette vue.</div>';
  };
  const escapeHtml = (value) => String(value).replace(/[&<>'"]/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
  document.getElementById('task-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const title = document.getElementById('task-title');
    const priority = document.getElementById('task-priority');
    if (!title.value.trim()) return;
    db.run('INSERT INTO tasks (title, priority) VALUES (?, ?)', [title.value.trim(), priority.value]);
    title.value = '';
    render();
    title.focus();
  });
  document.querySelector('.filters').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    filter = button.dataset.filter;
    document.querySelectorAll('.filters button').forEach((item) => item.classList.toggle('active', item === button));
    render();
  });
  list.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    const task = event.target.closest('.task');
    if (!button || !task) return;
    if (button.dataset.action === 'toggle') db.run('UPDATE tasks SET completed = 1 - completed WHERE id = ?', [Number(task.dataset.id)]);
    if (button.dataset.action === 'delete') db.run('DELETE FROM tasks WHERE id = ?', [Number(task.dataset.id)]);
    render();
  });
  document.getElementById('today').textContent = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  render();
}).catch((error) => { document.body.innerHTML = '<p style="padding:2rem">Impossible de démarrer SQLite. Recharge la page.</p>'; console.error(error); });$js$,
$sql$CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'normal',
  completed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);$sql$,
'Application de tâches avec filtres, priorités et sauvegarde SQLite.'
);

INSERT INTO public.app_databases (project_id, data_base64) VALUES ('11111111-1111-4111-8111-111111111111', '');