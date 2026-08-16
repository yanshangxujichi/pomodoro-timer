const { createCanvas, registerFont } = require('canvas');
const fs = require('fs');
const path = require('path');

// Register fonts
const fontDir = 'C:/Users/赤狗开耀/.claude/skills/anthropics-skills-canvas-design/canvas-fonts';
registerFont(fontDir + '/WorkSans-Regular.ttf', { family: 'Work Sans' });
registerFont(fontDir + '/WorkSans-Bold.ttf', { family: 'Work Sans', weight: 'bold' });
registerFont(fontDir + '/Outfit-Regular.ttf', { family: 'Outfit' });
registerFont(fontDir + '/Outfit-Bold.ttf', { family: 'Outfit', weight: 'bold' });
registerFont(fontDir + '/Jura-Light.ttf', { family: 'Jura', weight: '300' });
registerFont(fontDir + '/Jura-Medium.ttf', { family: 'Jura', weight: '500' });
registerFont(fontDir + '/GeistMono-Regular.ttf', { family: 'Geist Mono' });
registerFont(fontDir + '/GeistMono-Bold.ttf', { family: 'Geist Mono', weight: 'bold' });
registerFont(fontDir + '/CrimsonPro-Regular.ttf', { family: 'Crimson Pro' });
registerFont(fontDir + '/IBMPlexSerif-Regular.ttf', { family: 'IBM Plex Serif' });

const W = 1400, H = 2200;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

// === Alpine Transit palette ===
const C = {
  sky:     '#EAF2F8',
  peak:    '#3A6D8C',
  deep:    '#1B3A52',
  teal:    '#2E7565',
  sage:    '#8FA89D',
  earth:   '#C4A882',
  warm:    '#EAD9C0',
  vermil:  '#C43D2E',
  cream:   '#F7F2EA',
  ink:     '#1C1C1C',
  slate:   '#5A6B72',
  gold:    '#B8935A',
  snow:    '#FCFCFC',
};

// Background
const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
bgGrad.addColorStop(0, C.sky);
bgGrad.addColorStop(0.25, C.snow);
bgGrad.addColorStop(0.65, C.cream);
bgGrad.addColorStop(1, C.warm);
ctx.fillStyle = bgGrad;
ctx.fillRect(0, 0, W, H);

// Topographic texture - subtle contour lines
ctx.save();
ctx.globalAlpha = 0.03;
for (let y = 280; y < H - 160; y += 10) {
  ctx.beginPath();
  ctx.moveTo(0, y);
  for (let x = 0; x < W; x += 20) {
    ctx.lineTo(x, y + Math.sin(x * 0.006 + y * 0.004) * 7 + Math.sin(x * 0.0025) * 5);
  }
  ctx.strokeStyle = C.peak;
  ctx.lineWidth = 0.5;
  ctx.stroke();
}
ctx.restore();

// === HEADER ===
const topY = 85;
ctx.fillStyle = C.slate;
ctx.font = '12px "Geist Mono"';
ctx.textAlign = 'center';
ctx.fillText('SICHUAN  ·  ALPINE TRANSIT', W/2, topY);

ctx.fillStyle = C.deep;
ctx.font = 'bold 58px "Outfit"';
ctx.fillText('川北五日游', W/2, topY + 52);

ctx.fillStyle = C.teal;
ctx.font = '24px "Jura"';
ctx.fillText('成都  ·  九寨沟  ·  黄龙', W/2, topY + 86);

ctx.fillStyle = C.slate;
ctx.font = '13px "Geist Mono"';
ctx.fillText('2026.06.30 — 2026.07.04', W/2, topY + 114);

// Decorative line
ctx.beginPath();
ctx.moveTo(W/2 - 140, topY + 138);
ctx.lineTo(W/2 + 140, topY + 138);
ctx.strokeStyle = C.vermil + '45';
ctx.lineWidth = 1;
ctx.stroke();

// Small diamond on line
ctx.fillStyle = C.vermil + '60';
ctx.beginPath();
ctx.moveTo(W/2, topY + 133);
ctx.lineTo(W/2 + 5, topY + 138);
ctx.lineTo(W/2, topY + 143);
ctx.lineTo(W/2 - 5, topY + 138);
ctx.closePath();
ctx.fill();

// === 5 DAY BANDS ===
const startY = 330;
const bandH = 340;
const bandGap = 16;
const leftM = 100;
const innerW = W - leftM * 2;

const days = [
  {
    num: '01', date: '6/30 TUESDAY',
    route: '成都  →  都江堰  →  熊猫谷',
    items: [
      ['交通', '天府T2大巴1.5h · 离堆公园→犀浦 高铁25min'],
      ['门票', '都江堰 ¥80  ·  熊猫谷 ¥55'],
      ['美食', '老号尤兔头  ·  钟鸭子（非遗甜皮鸭）'],
      ['住宿', '明宇丽呈酒店（成都 · 春熙路太古里）'],
    ],
    accent: C.teal,
    icon: '⛰',
  },
  {
    num: '02', date: '7/1 WEDNESDAY',
    route: '三星堆  →  川青高铁  →  九寨沟口',
    items: [
      ['交通', '成都东→三星堆站 C9470 · C9474三星堆→黄龙九寨 1.5h'],
      ['门票', '三星堆博物馆 ¥72（提前5天预约）'],
      ['美食', '龙抄手  ·  代木儿连山回锅肉  ·  鹰组合藏餐'],
      ['住宿', '宜尚plus酒店（九寨沟千古情）'],
    ],
    accent: C.peak,
    icon: '⌄',
  },
  {
    num: '03', date: '7/2 WEDNESDAY',
    route: '九寨沟  ·  全日 8 小时深度游览',
    items: [
      ['交通', '全程观光车 ¥90 · 沟口拼车→松潘 2h ¥50'],
      ['门票', '九寨沟 ¥280 · 五花海 · 长海(3100m) · 五彩池 · 珍珠滩'],
      ['美食', '自带干粮进沟  ·  松潘牦牛肉汤锅'],
      ['住宿', '松潘万信至格酒店（黄龙九寨高铁站旁）'],
    ],
    accent: C.deep,
    icon: '△',
  },
  {
    num: '04', date: '7/3 THURSDAY',
    route: '黄龙  →  高铁回成都  →  庆功火锅',
    items: [
      ['交通', '包车→黄龙 30min · C9473 黄龙九寨→成都东 1h42m'],
      ['门票', '黄龙 ¥270 · 五彩池 3576m（此行最高点！）'],
      ['美食', '黄龙游客中心简餐  ·  吼堂老火锅（太古里）'],
      ['住宿', '明宇丽呈酒店（成都 · 春熙路太古里）'],
    ],
    accent: C.vermil,
    icon: '▲',
  },
  {
    num: '05', date: '7/4 FRIDAY',
    route: '杜甫草堂  →  武侯祠  →  锦里古街',
    items: [
      ['交通', '成都地铁 · 全天 ¥15 · 各景点间打车 < ¥30'],
      ['门票', '杜甫草堂 ¥50 · 武侯祠 ¥50 · 锦里 免费'],
      ['美食', '陈麻婆豆腐（中华老字号） ·  锦里小吃一条街'],
      ['住宿', '明宇丽呈酒店（续住 / 退房返程）'],
    ],
    accent: C.sage,
    icon: '⌂',
  },
];

days.forEach((day, i) => {
  const y = startY + i * (bandH + bandGap);

  // Band background with subtle gradient
  ctx.save();
  const bgGrad2 = ctx.createLinearGradient(leftM, y, leftM, y + bandH);
  bgGrad2.addColorStop(0, day.accent + '0E');
  bgGrad2.addColorStop(0.5, day.accent + '18');
  bgGrad2.addColorStop(1, day.accent + '0A');
  ctx.fillStyle = bgGrad2;
  ctx.beginPath();
  ctx.roundRect(leftM, y, innerW, bandH, 8);
  ctx.fill();
  ctx.restore();

  // Thin bottom edge
  ctx.strokeStyle = day.accent + '20';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftM + 20, y + bandH);
  ctx.lineTo(leftM + innerW - 20, y + bandH);
  ctx.stroke();

  // === LARGE DAY NUMBER BG ===
  ctx.fillStyle = day.accent + '10';
  ctx.font = 'bold 150px "Outfit"';
  ctx.textAlign = 'right';
  ctx.fillText(day.num, leftM + innerW - 25, y + bandH - 30);

  // Day number + date
  ctx.fillStyle = day.accent;
  ctx.font = 'bold 38px "Outfit"';
  ctx.textAlign = 'left';
  ctx.fillText('Day ' + day.num, leftM + 28, y + 55);

  ctx.fillStyle = C.slate;
  ctx.font = '12px "Geist Mono"';
  ctx.fillText(day.date, leftM + 190, y + 53);

  // Route line
  ctx.fillStyle = C.ink;
  ctx.font = 'bold 20px "Work Sans"';
  ctx.fillText(day.route, leftM + 28, y + 92);

  // Route underline
  ctx.fillStyle = day.accent + '30';
  ctx.fillRect(leftM + 28, y + 100, ctx.measureText(day.route).width, 1.5);

  // === 4 ITEM ROWS ===
  const itemStartY = y + 130;
  const itemH = 47;

  day.items.forEach((item, ii) => {
    const iy = itemStartY + ii * itemH;

    // Label pill
    ctx.fillStyle = day.accent + '20';
    ctx.beginPath();
    ctx.roundRect(leftM + 28, iy + 5, 36, 20, 4);
    ctx.fill();

    ctx.fillStyle = day.accent;
    ctx.font = '11px "Geist Mono"';
    ctx.textAlign = 'center';
    ctx.fillText(item[0], leftM + 46, iy + 19);

    // Value
    ctx.fillStyle = C.ink;
    ctx.font = '14px "Work Sans"';
    ctx.textAlign = 'left';
    ctx.fillText(item[1], leftM + 80, iy + 19);
  });
});

// === CONNECTING DOTS between days (left side) ===
for (let i = 0; i < days.length - 1; i++) {
  const y1 = startY + i * (bandH + bandGap) + bandH;
  const y2 = startY + (i + 1) * (bandH + bandGap);
  const cx = leftM - 20;

  ctx.strokeStyle = C.slate + '20';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(cx, y1 + 12);
  ctx.lineTo(cx, y2 - 12);
  ctx.stroke();
  ctx.setLineDash([]);

  // Small circle
  ctx.fillStyle = days[i+1].accent + '40';
  ctx.beginPath();
  ctx.arc(cx, (y1 + y2) / 2, 3, 0, Math.PI * 2);
  ctx.fill();
}

// === ALTITUDE TRACK (right side) ===
const altData = [
  { alt: '500m', label: '成都平原' },
  { alt: '2000m', label: '九寨沟口' },
  { alt: '3100m', label: '长海' },
  { alt: '3576m', label: '黄龙五彩池' },
  { alt: '500m', label: '返回成都' },
];
const altRight = W - 55;
ctx.fillStyle = C.slate + '30';
ctx.font = '9px "Geist Mono"';
ctx.textAlign = 'right';
altData.forEach((ad, i) => {
  const ay = startY + i * (bandH + bandGap) + bandH / 2 + 10;
  ctx.fillText(ad.alt, altRight, ay - 4);
  ctx.fillText(ad.label, altRight, ay + 10);
  ctx.fillStyle = C.slate + '15';
  ctx.fillRect(altRight + 6, ay - 16, 0.8, 30);
  ctx.fillStyle = C.slate + '30';
});

// === FOOTER ===
const footY = H - 135;

// Cost bar
ctx.fillStyle = C.deep;
ctx.beginPath();
ctx.roundRect(W/2 - 220, footY - 10, 440, 85, 6);
ctx.fill();

ctx.fillStyle = C.snow;
ctx.font = '13px "Geist Mono"';
ctx.textAlign = 'center';
ctx.fillText('TOTAL ESTIMATED COST', W/2, footY + 16);
ctx.font = 'bold 30px "Outfit"';
ctx.fillText('¥ 3,500 — 4,000 / 人', W/2, footY + 52);

// Disclaimer
ctx.fillStyle = C.slate + '70';
ctx.font = '11px "Geist Mono"';
ctx.fillText('不含往返机票及个人购物  ·  所有门票需提前线上预约  ·  海拔 2000m – 3576m', W/2, footY + 68);

// === SAVE ===
const buf = canvas.toBuffer('image/png');
fs.writeFileSync(path.join(__dirname, '川北五日游.png'), buf);
console.log('DONE: 川北五日游.png (' + W + 'x' + H + ')');
