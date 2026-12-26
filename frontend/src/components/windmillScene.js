// Original pixel artwork, composed on the measured 240 × 84 landscape grid.
export function createWindmillScene(canvas, dark) {
  const ctx = canvas.getContext("2d");
  const width = 240, height = 84;
  canvas.width = width;
  canvas.height = height;
  ctx.imageSmoothingEnabled = false;
  const p = dark ? {
    sky: ["#040a1f", "#0c1738"], far: "#13244d", near: "#0e1c3d",
    ground: "#08112a", trunk: "#090f1f", bark: "#0b1428",
    leaves: ["#0b1a33", "#132a4d", "#1e3d66"],
    timber: "#3a2f45", seam: "#292235", edge: "#483951", door: "#120d1a",
    rod: "#120d1a", sail: "#b9a98a", grass: ["#284b75", "#1c3657"],
    bird: "#9fb4e6",
  } : {
    sky: ["#9fd3e6", "#c4e3e9"], far: "#a9cbbf", near: "#8fb79a",
    ground: "#b7d39b", trunk: "#5b4636", bark: "#654d3a",
    leaves: ["#3f6b45", "#56884f", "#76a65c"],
    timber: "#9c6b45", seam: "#795033", edge: "#b28252", door: "#3b2419",
    rod: "#513622", sail: "#e4c999", grass: ["#a6cf7d", "#8fbf6a"],
    bird: "#334155",
  };
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  // Scanline fills keep edges on whole pixels, including rotating sails.
  function polygon(points, color) {
    const minY = Math.floor(Math.min(...points.map(p => p[1])));
    const maxY = Math.ceil(Math.max(...points.map(p => p[1])));
    for (let y = minY; y < maxY; y++) {
      const intersections = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        if ((a[1] <= y + .5 && b[1] > y + .5) || (b[1] <= y + .5 && a[1] > y + .5)) {
          intersections.push(a[0] + (y + .5 - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
      }
      intersections.sort((a,b) => a-b);
      for (let i = 0; i + 1 < intersections.length; i += 2) {
        const left = Math.ceil(intersections[i] - .5), right = Math.ceil(intersections[i + 1] - .5);
        rect(left, y, right - left, 1, color);
      }
    }
  }
  let seed = 91;
  const random = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;
  const stars = Array.from({ length: 88 }, () => ({
    x: Math.floor(random() * width), y: Math.floor(random() * 61),
    phase: random() * Math.PI * 2, brightness: .3 + random() * .6,
  }));
  const grass = Array.from({ length: 80 }, (_, i) => ({
    x: i * 3, h: 2 + Math.floor(random() * 4), phase: random() * Math.PI * 2,
  }));
  const sky = ctx.createLinearGradient(0, 0, 0, 43);
  sky.addColorStop(0, p.sky[0]);
  sky.addColorStop(1, p.sky[1]);

  function tree(x, mirror, offset, trunkWidth) {
    const left = x - Math.floor(trunkWidth / 2);
    rect(left, 12, trunkWidth, 58, p.trunk);
    if (!dark) {
      rect(left, 23, 1, 44, p.bark);
      rect(x + 2, 35, 1, 10, p.bark);
    }
    const shape = [[-29,-5],[-21,6],[-23,12],[-29,16],[-29,20],[-20,20],
      [-18,17],[-12,19],[-8,16],[-3,19],[3,17],[7,20],[11,19],[12,25],
      [17,25],[17,21],[23,22],[23,16],[27,15],[26,11],[30,8],[29,-5]];
    const points = shape.map(([dx,dy]) => [x + dx * mirror, dy + offset]);
    polygon(points,p.leaves[0]);
    polygon([[-25,-4],[-24,6],[-18,10],[-19,14],[-10,15],[-6,12],[0,17],
      [9,16],[13,12],[22,14],[25,7],[23,-4]].map(([dx,dy])=>[x+dx*mirror,dy+offset]),p.leaves[1]);
    polygon([[-19,-6],[-18,1],[-12,4],[-7,3],[-5,7],[3,9],[9,8],[11,5],
      [18,5],[20,0],[20,-6]].map(([dx,dy])=>[x+dx*mirror,dy+offset]),p.leaves[2]);
  }

  return function draw(seconds) {
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    if (dark) {
      for (const star of stars) {
        ctx.globalAlpha = star.brightness * (Math.sin(seconds * 2 + star.phase) > .5 ? 1 : .45);
        rect(star.x, star.y, 1, 1, "#d5dff9");
      }
      ctx.globalAlpha = 1;
    } else {
      for (const [start, y, speed] of [[82,17,4],[181,24,5]]) {
        const x = (start + seconds * speed) % 280 - 20;
        rect(x, y, 18, 3, "#f1fbfc");
        rect(x + 4, y - 2, 9, 2, "#f1fbfc");
      }
    }
    // The reference has birds in both themes; a compact three-pixel wingbeat.
    for (const [start,y,speed] of [[151,11,7],[169,26,8]]) {
      const x = (start + seconds * speed) % 280 - 20;
      const flap = Math.floor(seconds * 5) % 2 ? 1 : -1;
      const center = y + Math.round(Math.sin(seconds * 1.2 + start) * .7);
      rect(x, center + flap, 2, 1, p.bird);
      rect(x + 2, center, 2, 1, p.bird);
      rect(x + 4, center + flap, 2, 1, p.bird);
    }
    for (let x = 0; x < width; x += 7) {
      const top = Math.round(39 + 3 * Math.sin(x / 23) + 1.7 * Math.sin(x / 7));
      rect(x, top, 7, 70 - top, p.far);
    }
    rect(0, 54, width, 30, p.near);
    rect(0, 70, width, 14, p.ground);
    tree(10, 1, -1, 7);
    tree(41, -.5, 3, 9);
    tree(200, 1, -2, 7);
    tree(231, -1, 1, 9);

    // Timber courses taper toward the roof, with a narrow sunlit edge.
    for (let y = 33; y < 70; y++) {
      const half = 3 + Math.round((y - 33) * 7 / 37);
      rect(120 - half, y, half * 2, 1, y % 6 === 5 ? p.seam : p.timber);
      rect(120 + half - 1, y, 1, 1, p.edge);
    }
    polygon([[114,34],[116,31],[120,29],[124,31],[126,34]],p.seam);
    rect(117,60,6,10,p.door);
    if (dark) {
      rect(119,46,3,3,"#f5d654");
      for (let i = 0; i < 3; i++) {
        rect(65 + i * 18, 60 + Math.round(Math.sin(seconds * .8 + i) * 2), 1, 1, "#f1d966");
      }
    }
    for (const tuft of grass) {
      const sway = Math.round(Math.sin(seconds * 2 + tuft.phase) * .7);
      rect(tuft.x, 71 - tuft.h, 1, tuft.h, p.grass[tuft.x % 4 ? 0 : 1]);
      rect(tuft.x + sway, 70 - tuft.h, 1, 1, p.grass[0]);
    }
    // 0.600 rad/s clockwise: measured over four complete reference turns.
    const angle = seconds * .6;
    for (let blade = 0; blade < 4; blade++) {
      const a = angle + blade * Math.PI / 2, cos = Math.cos(a), sin = Math.sin(a);
      const rotate = ([x,y]) => [120 + x * cos - y * sin, 32 + x * sin + y * cos];
      polygon([[-.5,-26],[.5,-26],[.5,0],[-.5,0]].map(rotate),p.rod);
      polygon([[2,-25],[4,-25],[4,-6],[2,-6]].map(rotate),p.sail);
    }
    rect(118,30,4,4,p.seam);
    rect(119,31,2,2,dark ? p.timber : p.edge);
  };
}
