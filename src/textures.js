// Canvas-drawn textures for the 3D scene: the live terminal, the SOC dashboard,
// the night-city window, gate labels and floating code panels.
import * as THREE from 'three';

export const C = {
  bg: '#05080b',
  teal: '#4af2c8',
  blue: '#6aa8ff',
  text: '#c9d6e2',
  muted: '#6b7b8c',
  amber: '#ffcc66',
  red: '#ff5c6c',
};
const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
const SANS = '"IBM Plex Sans", system-ui, sans-serif';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function scanlines(g, w, h, a = 0.06) {
  g.fillStyle = `rgba(0,0,0,${a})`;
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
}

/* ---------------- Terminal ---------------- */

const SCRIPT = [
  ['cmd', 'whoami'],
  ['out', 'leen_bajunaid  ·  cybersecurity specialist & software developer', C.text],
  ['cmd', 'cat focus.txt'],
  ['out', 'network security · SOC & detection · GRC · full-stack dev', C.blue],
  ['cmd', 'ssh admin@fortigate-70f'],
  ['out', 'FGT70F # get system status', C.teal],
  ['out', '  Firewall .......... FortiGate 70F   [ NGFW ]', C.text],
  ['out', '  UTM profiles ...... AV · IPS · Web Filter   [ enabled ]', C.text],
  ['out', '  Segments .......... servers | endpoints   [ isolated ]', C.text],
  ['cmd', 'systemctl status wazuh-manager'],
  ['out', '● wazuh-manager.service — Wazuh SIEM   active (running)', C.teal],
  ['cmd', 'tail -f alerts.json | jq .rule.description'],
  ['out', '[lvl 10] Multiple authentication failures   → source blocked', C.red],
  ['out', '[lvl  7] SPF / DKIM fail · suspicious sender  → quarantined', C.amber],
  ['out', '[lvl  3] Agent ws-07 reconnected             → ok', C.muted],
  ['cmd', 'python3 hythrmia.py --scan iot'],
  ['out', '[+] devices found ...  wifi · bluetooth · zigbee · z-wave', C.text],
  ['out', '[!] weak credentials: 2    [!] outdated firmware: 1', C.amber],
  ['out', '[✓] report generated → CVE lookup complete', C.teal],
  ['cmd', 'echo "secure by design."'],
  ['out', 'secure by design.', C.text],
];

export class Terminal {
  constructor() {
    this.w = 1280; this.h = 720;
    this.c = canvas(this.w, this.h);
    this.g = this.c.getContext('2d');
    this.texture = tex(this.c);
    this.lines = [];
    this.step = 0; this.chars = 0; this.timer = 0; this.blink = 0;
    this.dirty = true;
  }
  reset() { this.lines = []; this.step = 0; this.chars = 0; this.timer = 0; }
  update(dt) {
    this.timer += dt; this.blink += dt;
    if (this.blink > 0.5) { this.blink = 0; this.cursor = !this.cursor; this.dirty = true; }
    const s = SCRIPT[this.step];
    if (!s) { if (this.timer > 4) this.reset(); return this.flush(); }
    if (s[0] === 'cmd') {
      if (this.chars === 0 && this.timer < 0.6) return this.flush();
      if (this.timer > 0.045) {
        this.timer = 0; this.chars++; this.dirty = true;
        if (this.chars > s[1].length) { this.lines.push(s); this.step++; this.chars = 0; }
      }
    } else if (this.timer > 0.11) {
      this.timer = 0; this.lines.push(s); this.step++; this.dirty = true;
    }
    this.flush();
  }
  flush() {
    if (!this.dirty) return;
    this.dirty = false;
    const { g, w, h } = this;
    g.fillStyle = C.bg; g.fillRect(0, 0, w, h);
    const grad = g.createRadialGradient(w / 2, h / 2, 100, w / 2, h / 2, w * 0.7);
    grad.addColorStop(0, 'rgba(74,242,200,0.05)'); grad.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    // title bar
    g.fillStyle = '#0c1218'; g.fillRect(0, 0, w, 48);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(30 + i * 26, 24, 8, 0, 7); g.fill(); });
    g.fillStyle = C.muted; g.font = `500 20px ${MONO}`; g.textAlign = 'center';
    g.fillText('leen@sec-ops: ~ — zsh', w / 2, 31); g.textAlign = 'left';

    const lh = 30, top = 90, max = Math.floor((h - top - 20) / lh);
    const rows = this.lines.slice();
    const cur = SCRIPT[this.step];
    if (cur && cur[0] === 'cmd') rows.push(['typing', cur[1].slice(0, this.chars)]);
    else if (!cur) rows.push(['typing', '']);
    const vis = rows.slice(-max);
    g.font = `400 22px ${MONO}`;
    vis.forEach((r, i) => {
      const y = top + i * lh;
      let x = 32;
      if (r[0] === 'cmd' || r[0] === 'typing') {
        g.fillStyle = C.teal; g.fillText('leen@sec-ops', x, y); x += g.measureText('leen@sec-ops').width;
        g.fillStyle = C.muted; g.fillText(':', x, y); x += g.measureText(':').width;
        g.fillStyle = C.blue; g.fillText('~', x, y); x += g.measureText('~').width;
        g.fillStyle = C.text; g.fillText('$ ', x, y); x += g.measureText('$ ').width;
        g.fillStyle = '#ffffff'; g.fillText(r[1], x, y); x += g.measureText(r[1]).width;
        if (r[0] === 'typing' && this.cursor) { g.fillStyle = C.teal; g.fillRect(x + 2, y - 20, 12, 25); }
      } else {
        g.fillStyle = r[2] || C.text; g.fillText(r[1], x, y);
      }
    });
    scanlines(g, w, h);
    this.texture.needsUpdate = true;
  }
}

/* ---------------- SOC dashboard ---------------- */

export class Dashboard {
  constructor() {
    this.w = 1024; this.h = 640;
    this.c = canvas(this.w, this.h);
    this.g = this.c.getContext('2d');
    this.texture = tex(this.c);
    this.series = Array.from({ length: 60 }, (_, i) => 0.4 + Math.sin(i * 0.4) * 0.15 + Math.random() * 0.15);
    this.bars = Array.from({ length: 12 }, () => Math.random());
    this.blocked = 1284; this.timer = 1;
    this.events = [
      ['FW', 'Policy hit · deny · inbound', C.amber],
      ['EDR', 'Quarantine · suspicious binary', C.red],
      ['SIEM', 'Agent enrolled · ws-12', C.teal],
      ['MAIL', 'DMARC fail · sender blocked', C.amber],
      ['NDR', 'Beacon pattern · investigating', C.red],
      ['FW', 'UTM signature update', C.teal],
    ];
  }
  update(dt) {
    this.timer += dt;
    if (this.timer < 0.25) return;
    this.timer = 0;
    this.series.shift();
    const last = this.series[this.series.length - 1];
    this.series.push(Math.min(0.95, Math.max(0.08, last + (Math.random() - 0.5) * 0.22)));
    this.bars = this.bars.map((b) => Math.min(1, Math.max(0.1, b + (Math.random() - 0.5) * 0.2)));
    if (Math.random() < 0.5) this.blocked += Math.ceil(Math.random() * 3);
    if (Math.random() < 0.15) this.events.unshift(this.events.pop());
    this.draw();
  }
  draw() {
    const { g, w, h } = this;
    g.fillStyle = '#060a0e'; g.fillRect(0, 0, w, h);
    g.fillStyle = C.teal; g.font = `600 22px ${SANS}`; g.fillText('SOC  //  SECURITY OVERVIEW', 28, 42);
    g.fillStyle = C.muted; g.font = `400 16px ${MONO}`; g.textAlign = 'right';
    g.fillText('● LIVE', w - 28, 42); g.textAlign = 'left';
    const kpis = [['Agents online', '24', C.teal], ['High alerts', '3', C.red], ['Threats blocked', this.blocked.toLocaleString('en-US'), C.blue]];
    kpis.forEach(([label, val, col], i) => {
      const x = 28 + i * 330, y = 66;
      g.fillStyle = '#0b1219'; g.fillRect(x, y, 310, 96);
      g.fillStyle = col; g.fillRect(x, y, 4, 96);
      g.fillStyle = C.muted; g.font = `400 16px ${SANS}`; g.fillText(label, x + 20, y + 32);
      g.fillStyle = '#fff'; g.font = `600 38px ${SANS}`; g.fillText(val, x + 20, y + 78);
    });
    // line chart
    const cx = 28, cy = 190, cw = 620, ch = 230;
    g.fillStyle = '#0b1219'; g.fillRect(cx, cy, cw, ch);
    g.fillStyle = C.muted; g.font = `400 15px ${SANS}`; g.fillText('Events / min', cx + 16, cy + 26);
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1;
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(cx, cy + i * ch / 5); g.lineTo(cx + cw, cy + i * ch / 5); g.stroke(); }
    const pts = this.series.map((v, i) => [cx + 10 + i * (cw - 20) / (this.series.length - 1), cy + ch - 14 - v * (ch - 50)]);
    const fill = g.createLinearGradient(0, cy, 0, cy + ch);
    fill.addColorStop(0, 'rgba(74,242,200,0.35)'); fill.addColorStop(1, 'rgba(74,242,200,0)');
    g.beginPath(); g.moveTo(pts[0][0], cy + ch); pts.forEach((p) => g.lineTo(p[0], p[1])); g.lineTo(pts[pts.length - 1][0], cy + ch); g.fillStyle = fill; g.fill();
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = C.teal; g.lineWidth = 3; g.stroke();
    // bars
    const bx = 668, by = 190, bw = 328;
    g.fillStyle = '#0b1219'; g.fillRect(bx, by, bw, ch);
    g.fillStyle = C.muted; g.fillText('Traffic by segment', bx + 16, by + 26);
    this.bars.forEach((b, i) => {
      const x = bx + 20 + i * 25, bh = b * (ch - 60);
      g.fillStyle = i % 3 === 0 ? C.blue : C.teal; g.globalAlpha = 0.85;
      g.fillRect(x, by + ch - 14 - bh, 16, bh); g.globalAlpha = 1;
    });
    // events
    const ey = 440;
    g.fillStyle = '#0b1219'; g.fillRect(28, ey, w - 56, 176);
    g.font = `400 16px ${MONO}`;
    this.events.slice(0, 5).forEach(([src, msg, col], i) => {
      const y = ey + 34 + i * 30;
      g.fillStyle = col; g.fillRect(44, y - 12, 8, 8);
      g.fillStyle = C.muted; g.fillText(src.padEnd(5, ' '), 64, y);
      g.fillStyle = C.text; g.fillText(msg, 140, y);
    });
    scanlines(g, w, h, 0.05);
    this.texture.needsUpdate = true;
  }
}

/* ---------------- Static textures ---------------- */

export function cityTexture() {
  const w = 768, h = 512, c = canvas(w, h), g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#04060d'); sky.addColorStop(0.6, '#0c1430'); sky.addColorStop(1, '#1a1636');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 70; i++) g.fillRect(Math.random() * w, Math.random() * h * 0.45, 1.5, 1.5);
  g.fillStyle = 'rgba(220,230,255,0.85)'; g.beginPath(); g.arc(w * 0.8, h * 0.18, 18, 0, 7); g.fill();
  let x = -10;
  while (x < w) {
    const bw = 40 + Math.random() * 80, bh = 90 + Math.random() * 300;
    const top = h - bh;
    g.fillStyle = '#05070c'; g.fillRect(x, top, bw, bh);
    if (Math.random() < 0.25) { g.fillStyle = '#ff4d5e'; g.fillRect(x + bw / 2 - 1.5, top - 12, 3, 4); }
    for (let wy = top + 10; wy < h - 6; wy += 12) {
      for (let wx = x + 6; wx < x + bw - 6; wx += 10) {
        if (Math.random() < 0.28) {
          g.fillStyle = Math.random() < 0.7 ? 'rgba(255,200,120,0.8)' : 'rgba(120,200,255,0.8)';
          g.fillRect(wx, wy, 4, 5);
        }
      }
    }
    x += bw + 4;
  }
  return tex(c);
}

export function labelTexture(index, title) {
  const w = 1024, h = 160, c = canvas(w, h), g = c.getContext('2d');
  g.textAlign = 'center';
  g.fillStyle = C.teal; g.font = `500 34px ${MONO}`;
  g.fillText(`${index}  //`, w / 2, 48);
  g.fillStyle = '#ffffff'; g.font = `700 76px ${SANS}`;
  g.fillText(title, w / 2, 132);
  return tex(c);
}

export function monogramTexture() {
  const w = 512, h = 512, c = canvas(w, h), g = c.getContext('2d');
  g.strokeStyle = C.teal; g.lineWidth = 10; g.shadowColor = C.teal; g.shadowBlur = 30;
  g.beginPath();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const px = w / 2 + Math.cos(a) * 200, py = h / 2 + Math.sin(a) * 200; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.closePath(); g.stroke();
  g.fillStyle = '#e8fffa'; g.font = `700 170px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('LB', w / 2, h / 2 + 8);
  return tex(c);
}

const SNIPPETS = [
  ['fortigate.conf', ['config firewall policy', '  edit 12', '    set name "servers-to-lan"', '    set srcintf "vlan-servers"', '    set dstintf "vlan-users"', '    set action accept', '    set utm-status enable', '    set av-profile "default"', '  next', 'end']],
  ['local_rules.xml', ['<group name="auth,">', '  <rule id="100210" level="10"', '        frequency="6" timeframe="120">', '    <if_matched_sid>5710</if_matched_sid>', '    <description>', '      Multiple auth failures', '    </description>', '  </rule>', '</group>']],
  ['scanner.py', ['@app.route("/api/scan")', 'def scan():', '    hosts = arp_scan(subnet)', '    for h in hosts:', '        h.ports = nmap(h.ip)', '        h.cves  = cve_lookup(h)', '        h.weak  = check_creds(h)', '    return jsonify(report(hosts))']],
  ['mail_triage.txt', ['From: "IT Helpdesk" <help@acc0unt-verify.co>', 'Authentication-Results:', '  spf=fail', '  dkim=none', '  dmarc=fail (p=reject)', '', 'verdict:  PHISHING', 'action:   block sender IP', 'report:   incident #INC-0427']],
  ['notify.sql', ['BEGIN', '  apex_web_service.make_rest_request(', '    p_url => wa_cloud_api_url,', '    p_http_method => \'POST\',', '    p_body => invitation_json', '  );', '  log_delivery_status(l_msg_id);', 'END;']],
];

export function codeTextures() {
  return SNIPPETS.map(([name, lines]) => {
    const w = 640, h = 440, c = canvas(w, h), g = c.getContext('2d');
    g.fillStyle = 'rgba(6,12,16,0.92)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(74,242,200,0.55)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
    g.fillStyle = 'rgba(74,242,200,0.12)'; g.fillRect(0, 0, w, 46);
    g.fillStyle = C.teal; g.font = `500 20px ${MONO}`; g.fillText(name, 20, 30);
    g.font = `400 20px ${MONO}`;
    lines.forEach((l, i) => {
      g.fillStyle = C.muted; g.fillText(String(i + 1).padStart(2, ' '), 18, 88 + i * 32);
      const t = l.trim();
      g.fillStyle = /^(config|edit|set|end|next|def|return|BEGIN|END|for|@)/.test(t) ? C.blue
        : /(fail|PHISHING|block)/.test(t) ? C.red
        : /^</.test(t) ? C.teal : C.text;
      g.fillText(l, 58, 88 + i * 32);
    });
    return tex(c);
  });
}
