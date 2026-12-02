import * as THREE from 'three/webgpu';

// Music-note sprites drawn with canvas paths (no font glyph dependency).
export function makeNoteTextures() {
  const draws = [eighth, beamed, quarter];
  return draws.map((draw) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.strokeStyle = '#fff';
    g.shadowColor = 'rgba(255,255,255,0.9)';
    g.shadowBlur = 10;
    draw(g);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

function head(g, x, y) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.42);
  g.beginPath();
  g.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function stem(g, x, y0, y1) {
  g.lineWidth = 4.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y0);
  g.lineTo(x, y1);
  g.stroke();
}

function eighth(g) {
  head(g, 52, 92);
  stem(g, 63, 88, 26);
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(63, 26);
  g.bezierCurveTo(72, 44, 92, 46, 84, 74);
  g.stroke();
}

function beamed(g) {
  head(g, 36, 96);
  head(g, 84, 86);
  stem(g, 47, 92, 30);
  stem(g, 95, 82, 20);
  g.beginPath();
  g.moveTo(45, 24);
  g.lineTo(97, 13);
  g.lineTo(97, 25);
  g.lineTo(45, 36);
  g.closePath();
  g.fill();
}

function quarter(g) {
  head(g, 56, 92);
  stem(g, 67, 88, 22);
}

// Gold small-caps nameplate for the fallboard
export function makeNameplateTexture() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 100;
  const g = c.getContext('2d');
  g.fillStyle = '#ffd59a';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '500 58px "Fraunces Variable", Georgia, serif';
  const text = 'A T K I N S   ·   M U S I C   S T U D I O S';
  g.fillText(text, c.width / 2, c.height / 2 + 3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
