import { createRequire } from 'node:module'; import path0 from 'path'; const req = createRequire(path0.join(process.cwd(), 'noop.js')); let chromium; try { ({ chromium } = req('playwright')); } catch { ({ chromium } = await import('playwright')); }
import fs from 'fs'; import path from 'path';
const dir = process.argv[2], out = process.argv[3];
const icons = fs.readdirSync(dir).filter(f=>/^icon-.*\.(png|svg)$/.test(f)).sort();
const cell = f => `<div style="text-align:center;font:12px sans-serif"><div style="width:180px;height:180px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;margin:8px"><img src="data:image/${f.endsWith('svg')?'svg+xml':'png'};base64,${fs.readFileSync(path.join(dir,f)).toString('base64')}" style="width:110px;height:110px"></div>${f}</div>`;
const html = `<body style="background:${process.env.SHEET_BG||'#F4F1EB'};margin:20px"><div style="display:grid;grid-template-columns:repeat(${process.env.SHEET_COLS||6},200px);gap:10px">${icons.map(cell).join('')}</div></body>`;
const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1300,height:520}});
await p.setContent(html); await p.screenshot({path:out, fullPage:true}); await b.close();
