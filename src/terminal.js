// Interactive terminal overlay: visitors type commands to explore the CV.
// Output is built with DOM nodes and textContent only (never innerHTML), so typed input can't inject markup.

const BASE = document.documentElement.lang === 'ar' ? '../' : './';
const EMAIL = 'bajunaidleen@gmail.com';
const LINKS = {
  email: `mailto:${EMAIL}`,
  linkedin: 'https://linkedin.com/in/leen-b-25646022a',
  github: 'https://github.com/leenBajunaid',
  cv: `${BASE}Leen_Bajunaid_CV.pdf`,
};
const SECTIONS = ['about', 'experience', 'projects', 'skills', 'credentials', 'contact'];

const DATA = {
  whoami: 'Leen Bajunaid — Cybersecurity Specialist & Software Developer · Jeddah, Saudi Arabia',
  about: [
    'Cybersecurity specialist and software developer who secures networks and builds web applications.',
    'Deploys FortiGate firewalls, segmented networks, Wazuh SIEM and EDR, and supports GRC and compliance.',
    'Develops React/TypeScript front ends, Python/Flask back ends and API integrations.',
    'EC-Council Certified SOC Analyst · certified Odoo 19 Project Leader.',
  ],
  experience: [
    ['Dec 2025 — now', 'Cybersecurity Specialist & Software Developer', 'Attar Software Engineering'],
    ['Nov 2025', 'AI & Cybersecurity Instructor', 'Teaching engagement'],
    ['Jun — Sep 2024', 'IT Security Intern', 'Bupa Health Care Insurance'],
  ],
  projects: [
    ['Hythrmia', 'IoT security scanner & device management', 'Python · Flask · React · TypeScript · MySQL · Docker'],
    ['WAF Demo Platform', 'input sanitisation & header hardening', 'Node.js · Express.js · SQLite3'],
    ['Advanced Web Security App', 'audits with Nikto, Nmap, iptables', 'React Native · Express.js'],
    ['Encryption Web Tool', 'browser-based symmetric encryption', 'Python · PyCryptodome'],
  ],
  skills: [
    ['security', 'Wazuh SIEM, EDR/NDR, incident response, phishing analysis, SPF/DKIM/DMARC, Nmap, Wireshark'],
    ['network ', 'FortiGate 70F/40F, Palo Alto, transparent mode, VLAN segmentation, firewall policies'],
    ['code    ', 'Python, Java, JavaScript, TypeScript, SQL, PL/SQL'],
    ['web/api ', 'React, React Native, Flask, Node.js, Express.js, REST APIs'],
    ['data    ', 'MySQL, Oracle, SQLite, Docker, Oracle APEX, Odoo 19'],
  ],
  certs: [
    ['EC-Council', 'Certified SOC Analyst (CSA)', 'Nov 2026'],
    ['Odoo', 'Project Leader On-Boarding (PLO), Odoo 19', 'Aug 2026'],
  ],
  education: 'B.Sc. Computer Science, specialisation in Cybersecurity — Effat University, 2021–2025',
};
const FILES = { 'about.txt': 'about', 'experience.log': 'experience', 'projects.md': 'projects', 'skills.json': 'skills', 'certs.pem': 'certs', 'education.txt': 'education', 'contact.vcf': 'contact' };

export function initTerminal() {
  const overlay = document.getElementById('term-overlay');
  if (!overlay) return;
  const out = overlay.querySelector('.tx-out');
  const input = overlay.querySelector('.tx-input');
  const history = []; let hIdx = 0; let lastFocus = null;

  /* ---------- output helpers ---------- */
  const line = (parts, cls) => {
    const p = document.createElement('p'); if (cls) p.className = cls;
    (Array.isArray(parts) ? parts : [parts]).forEach((part) => {
      if (part instanceof Node) p.append(part);
      else if (typeof part === 'string') p.append(part);
      else { const s = document.createElement('span'); s.className = part.c; s.textContent = part.t; p.append(s); }
    });
    out.append(p); return p;
  };
  const link = (text, href) => { const a = document.createElement('a'); a.href = href; a.textContent = text; if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
  const blank = () => line(' ');
  const scroll = () => { out.scrollTop = out.scrollHeight; };

  function promptEcho(cmd) { line([{ t: 'visitor@leen', c: 'g' }, { t: ':', c: 'm' }, { t: '~', c: 'b' }, '$ ', cmd], 'tx-cmd'); }

  /* ---------- commands ---------- */
  const goTo = (id) => { close(); setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 120); };
  const C = {
    help() {
      line({ t: 'available commands', c: 'g' });
      [['whoami', 'who is Leen'], ['about', 'short profile'], ['experience', 'work history'], ['projects', 'things I built'], ['skills', 'technical toolkit'], ['certs', 'certifications'], ['education', 'degree'], ['contact', 'how to reach me'], ['neofetch', 'system summary'], ['cv', 'open my CV (PDF)'], ['goto <section>', SECTIONS.join(' · ')], ['ls / cat <file>', 'browse files'], ['clear · history · exit', '']]
        .forEach(([c, d]) => line([{ t: c.padEnd(24, ' '), c: 'b' }, { t: d, c: 'm' }]));
      line({ t: 'tip: try  sudo hire-leen', c: 'a' });
    },
    whoami() { line(DATA.whoami); },
    about() { DATA.about.forEach((t) => line(t)); },
    experience() { DATA.experience.forEach(([d, r, o]) => line([{ t: d.padEnd(17, ' '), c: 'm' }, { t: r, c: 'w' }, { t: `  @ ${o}`, c: 'b' }])); },
    projects() { DATA.projects.forEach(([n, d, s], i) => { line([{ t: `[${i + 1}] `, c: 'g' }, { t: n, c: 'w' }, { t: ` — ${d}`, c: '' }]); line({ t: `    ${s}`, c: 'm' }); }); line([{ t: 'more → ', c: 'm' }, link('github.com/leenBajunaid', LINKS.github)]); },
    skills() { DATA.skills.forEach(([k, v]) => line([{ t: `${k}  `, c: 'g' }, v])); },
    certs() { DATA.certs.forEach(([i, n, d]) => line([{ t: '✓ ', c: 'g' }, { t: n, c: 'w' }, { t: `  ${i} · ${d}`, c: 'm' }])); line({ t: '+ 6 courses: IBM, Duke, Google, CSE', c: 'm' }); },
    education() { line(DATA.education); },
    contact() {
      line([{ t: 'email     ', c: 'b' }, link(EMAIL, LINKS.email)]);
      line([{ t: 'linkedin  ', c: 'b' }, link('linkedin.com/in/leen-b-25646022a', LINKS.linkedin)]);
      line([{ t: 'github    ', c: 'b' }, link('github.com/leenBajunaid', LINKS.github)]);
      line([{ t: 'location  ', c: 'b' }, 'Jeddah, Saudi Arabia']);
    },
    neofetch() {
      const art = ['   ▄▄▄▄▄▄   ', '  █ LB   █  ', '  █  >_  █  ', '   ▀▀▀▀▀▀   '];
      const info = [['user', 'leen@bajunaid'], ['role', 'Cybersecurity Specialist & Software Developer'], ['based', 'Jeddah, Saudi Arabia'], ['cert', 'EC-Council CSA · Odoo 19 PLO'], ['stack', 'FortiGate · Wazuh · React · Python'], ['lang', 'Arabic (native) · English (C2)']];
      info.forEach(([k, v], i) => line([{ t: art[i] || '            ', c: 'g' }, { t: `${k.padEnd(6, ' ')} `, c: 'b' }, v]));
    },
    cv() { line({ t: 'opening Leen_Bajunaid_CV.pdf …', c: 'g' }); window.open(LINKS.cv, '_blank', 'noopener'); },
    ls() { line(Object.keys(FILES).concat(['cv.pdf']).map((f) => ({ t: `${f}   `, c: f.endsWith('.pdf') ? 'a' : 'b' }))); },
    cat(arg) {
      if (arg === 'cv.pdf') return C.cv();
      const cmd = FILES[arg];
      if (cmd) return C[cmd]();
      line({ t: `cat: ${arg || ''}: no such file — try ls`, c: 'r' });
    },
    goto(arg) { const id = (arg || '').replace(/^#/, ''); if (SECTIONS.includes(id) || id === 'hero') { line({ t: `→ ${id}`, c: 'g' }); goTo(id); } else line({ t: `goto: unknown section — ${SECTIONS.join(', ')}`, c: 'r' }); },
    cd(arg) { C.goto(arg); },
    nmap(arg) {
      line({ t: `Starting Nmap scan on ${arg || 'leen'} …`, c: 'm' });
      line({ t: 'Host is up (latency: low, curiosity: high).', c: '' });
      [['network-security', 'open'], ['soc-monitoring', 'open'], ['grc-compliance', 'open'], ['web-development', 'open'], ['collaboration', 'open']].forEach(([s, st]) => line([{ t: s.padEnd(22, ' '), c: 'w' }, { t: st, c: 'g' }]));
      line({ t: 'Nmap done: 1 host up. No vulnerabilities found.', c: 'm' });
    },
    sudo(arg, raw) {
      if (/hire/.test(raw)) {
        line({ t: '[sudo] verifying recruiter credentials … ✓', c: 'a' });
        line({ t: 'access granted. drafting an email to Leen …', c: 'g' });
        setTimeout(() => { location.href = `${LINKS.email}?subject=${encodeURIComponent("Let's work together")}`; }, 900);
      } else line({ t: 'visitor is not in the sudoers file. This incident will be reported. 🙂', c: 'r' });
    },
    rm(arg, raw) { line({ t: /-rf/.test(raw) ? 'nice try. this system is hardened.' : 'rm: permission denied', c: 'r' }); },
    echo(arg, raw) { line(raw.replace(/^echo\s*/, '')); },
    date() { line(new Date().toString()); },
    history() { history.forEach((h, i) => line([{ t: String(i + 1).padStart(3, ' ') + '  ', c: 'm' }, h])); },
    clear() { out.textContent = ''; },
    exit() { close(); },
    hire(a, raw) { C.sudo(a, 'hire'); },
  };
  C.linkedin = () => { line({ t: 'opening LinkedIn …', c: 'g' }); window.open(LINKS.linkedin, '_blank', 'noopener'); };
  C.github = () => { line({ t: 'opening GitHub …', c: 'g' }); window.open(LINKS.github, '_blank', 'noopener'); };
  C.email = () => { location.href = LINKS.email; };

  function runCommand(raw) {
    const cmd = raw.trim();
    promptEcho(cmd);
    if (!cmd) return scroll();
    history.push(cmd); hIdx = history.length;
    const [name, ...rest] = cmd.split(/\s+/);
    const fn = C[name.toLowerCase()];
    if (fn) fn(rest.join(' '), cmd);
    else line({ t: `command not found: ${name}. type 'help'`, c: 'r' });
    scroll();
  }

  /* ---------- phones: fit above the on-screen keyboard, lock the page behind ---------- */
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const vv = window.visualViewport;
  function fit() { // the visual viewport shrinks when the iPhone/Android keyboard opens
    if (!vv) return;
    overlay.style.top = `${vv.offsetTop}px`;
    overlay.style.height = `${vv.height}px`;
    overlay.style.bottom = 'auto';
    scroll();
  }
  let savedY = 0;
  function lockPage() { // iOS Safari ignores overflow:hidden on body, so pin the body in place
    savedY = window.scrollY;
    const b = document.body.style;
    b.position = 'fixed'; b.top = `-${savedY}px`; b.left = '0'; b.right = '0'; b.width = '100%';
  }
  function unlockPage() {
    const b = document.body.style;
    b.position = ''; b.top = ''; b.left = ''; b.right = ''; b.width = '';
    window.scrollTo(0, savedY);
  }

  /* ---------- open / close ---------- */
  let greeted = false;
  function open() {
    if (!overlay.hidden) return;
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.documentElement.classList.add('term-open');
    lockPage();
    if (vv) { fit(); vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
    requestAnimationFrame(() => overlay.classList.add('show'));
    if (!greeted) {
      greeted = true;
      line({ t: 'Welcome to leen@sec-ops — an interactive CV.', c: 'w' });
      line([{ t: touch ? 'Tap a command below, or tap the prompt to type. Try ' : 'Type ', c: 'm' }, { t: touch ? 'neofetch' : 'help', c: 'g' }, { t: touch ? '.' : ' to see commands, or try ', c: 'm' }].concat(touch ? [] : [{ t: 'neofetch', c: 'g' }, { t: '.', c: 'm' }]));
      blank();
    }
    // On phones don't pop the keyboard up straight away: it would cover the output and the command chips.
    if (!touch) input.focus();
  }
  function close() {
    if (overlay.hidden) return;
    input.blur();
    overlay.classList.remove('show');
    document.documentElement.classList.remove('term-open');
    if (vv) { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); }
    unlockPage();
    setTimeout(() => {
      overlay.hidden = true;
      overlay.style.top = overlay.style.height = overlay.style.bottom = '';
      if (!touch) lastFocus?.focus?.();
    }, 200);
  }

  document.querySelectorAll('[data-open-terminal]').forEach((b) => b.addEventListener('click', open));
  overlay.querySelector('.tx-close').addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  overlay.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => { runCommand(b.dataset.cmd); if (!touch) input.focus(); }));
  overlay.querySelector('.tx-body').addEventListener('click', (e) => { if (!e.target.closest('a,button') && !(touch && e.target.closest('.tx-out'))) input.focus(); });
  input.addEventListener('focus', () => setTimeout(fit, 300)); // after the keyboard finishes sliding up

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { runCommand(input.value); input.value = ''; }
    else if (e.key === 'ArrowUp') { if (hIdx > 0) { hIdx--; input.value = history[hIdx]; } e.preventDefault(); }
    else if (e.key === 'ArrowDown') { if (hIdx < history.length - 1) { hIdx++; input.value = history[hIdx]; } else { hIdx = history.length; input.value = ''; } e.preventDefault(); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const v = input.value; const words = v.split(' ');
      const pool = words.length > 1 ? (['goto', 'cd'].includes(words[0]) ? SECTIONS : Object.keys(FILES).concat('cv.pdf')) : Object.keys(C);
      const hit = pool.find((c) => c.startsWith(words[words.length - 1]));
      if (hit) { words[words.length - 1] = hit; input.value = words.join(' ') + (words.length === 1 ? ' ' : ''); }
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); C.clear(); }
  });

  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if (!overlay.hidden && e.key === 'Escape') { close(); return; }
    if (overlay.hidden && !typing && (e.key === '`' || e.key === '~')) { e.preventDefault(); open(); }
  });
}
