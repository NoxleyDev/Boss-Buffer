/*
 * BOSS BUFFER 0.3.2
 * Offline WebGL 1 renderer with a real depth buffer.
 * Fixes: pointer lock (no duplicate OS cursor/crosshair), relative mouse sensitivity,
 * and correct 3D visibility/occlusion through the GPU depth buffer.
 */
(() => {
  'use strict';

  const canvas = document.getElementById('scene');
  const game = document.getElementById('game');
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: true,
    depth: true,
    stencil: false,
    powerPreference: 'high-performance'
  }) || canvas.getContext('experimental-webgl');

  const ui = {
    crosshair: document.getElementById('crosshair'),
    lookHint: document.getElementById('look-hint'),
    computerHint: document.getElementById('computer-hint'),
    resumeHint: document.getElementById('resume-hint'),
    resumeButton: document.getElementById('resume-button'),
    osView: document.getElementById('os-view'),
    toast: document.getElementById('toast'),
    boot: document.getElementById('boot-screen'),
    enterButton: document.getElementById('enter-button'),
    helpPanel: document.getElementById('help-panel'),
    dismissHelp: document.getElementById('dismiss-help'),
    osClock: document.getElementById('os-clock')
  };

  if (!gl) {
    ui.boot.innerHTML = '<div class="boot-card"><div class="boot-title">WEBGL NOT AVAILABLE</div><p class="boot-instructions">This prototype needs a browser with WebGL enabled. Try the latest Chrome or Edge and enable hardware acceleration.</p></div>';
    return;
  }

  const state = {
    width: 1,
    height: 1,
    dpr: 1,
    started: false,
    locked: false,
    computerMode: false,
    osVisible: false,
    cameraZoom: 0,
    cameraZoomTarget: 0,
    computerProgress: 0,
    computerProgressTarget: 0,
    renderDirty: true,
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    toastUntil: 0,
    dayFinished: false,
  };

  // Mouse sensitivity remains deliberately gentle; relative movement keeps it consistent.
  const MOUSE_SENSITIVITY_X = 0.00185;
  const MOUSE_SENSITIVITY_Y = 0.00155;
  const LOOK_SMOOTHING = 0.20;
  const MONITOR_CENTER_X = 0.92;
  const MONITOR_CENTER_Z = 0.79;
  const PLAYER_Z = 5.55;
  const MONITOR_YAW = Math.atan2(MONITOR_CENTER_X, PLAYER_Z - MONITOR_CENTER_Z);
  const YAW_LIMIT = 1.12;
  const PITCH_LIMIT_UP = 0.70;
  const PITCH_LIMIT_DOWN = -0.68;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader) || 'Unknown shader error';
      gl.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  }

  function createProgram(vertexSource, fragmentSource) {
    const program = gl.createProgram();
    gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || 'Unable to link WebGL program');
    }
    return program;
  }

  const program = createProgram(
    `attribute vec3 aPosition;
     attribute vec3 aColor;
     uniform mat4 uProjection;
     uniform mat4 uView;
     varying vec3 vColor;
     void main() {
       gl_Position = uProjection * uView * vec4(aPosition, 1.0);
       vColor = aColor;
     }`,
    `precision mediump float;
     varying vec3 vColor;
     void main() {
       gl_FragColor = vec4(vColor, 1.0);
     }`
  );

  const attrib = {
    position: gl.getAttribLocation(program, 'aPosition'),
    color: gl.getAttribLocation(program, 'aColor')
  };
  const uniform = {
    projection: gl.getUniformLocation(program, 'uProjection'),
    view: gl.getUniformLocation(program, 'uView')
  };

  const positions = [];
  const colors = [];

  function parseColor(hex) {
    const value = hex.replace('#', '');
    return [parseInt(value.slice(0, 2), 16) / 255, parseInt(value.slice(2, 4), 16) / 255, parseInt(value.slice(4, 6), 16) / 255];
  }

  function shadeColor(hex, factor) {
    return parseColor(hex).map(c => clamp(c * factor, 0, 1));
  }

  function triangle(a, b, c, color) {
    for (const p of [a, b, c]) {
      positions.push(p[0], p[1], p[2]);
      colors.push(color[0], color[1], color[2]);
    }
  }

  function quad(a, b, c, d, color) {
    triangle(a, b, c, color);
    triangle(a, c, d, color);
  }

  // Every box is a closed mesh. Depth testing decides which surface is visible;
  // no painter's-algorithm polygon sorting is used in this version.
  function addBox(cx, cy, cz, sx, sy, sz, color, opts = {}) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const ry = opts.rotationY || 0;
    const cr = Math.cos(ry), sr = Math.sin(ry);
    const local = [
      [-hx,-hy,-hz], [hx,-hy,-hz], [hx,hy,-hz], [-hx,hy,-hz],
      [-hx,-hy,hz], [hx,-hy,hz], [hx,hy,hz], [-hx,hy,hz]
    ];
    const v = local.map(([x,y,z]) => [cx + x*cr + z*sr, cy + y, cz - x*sr + z*cr]);
    const faces = [
      [4,5,6,7, 1.04], // front (+Z)
      [1,0,3,2, 0.72], // back (-Z)
      [5,1,2,6, 0.84], // right (+X)
      [0,4,7,3, 0.78], // left (-X)
      [3,7,6,2, 1.13], // top (+Y)
      [0,1,5,4, 0.62]  // bottom (-Y)
    ];
    for (const [a,b,c,d,light] of faces) quad(v[a], v[b], v[c], v[d], shadeColor(color, light));
  }

  function addCylinder(cx, cy, cz, radius, height, color, segments = 14) {
    const topY = cy + height / 2;
    const bottomY = cy - height / 2;
    const topCenter = [cx, topY, cz];
    const bottomCenter = [cx, bottomY, cz];
    const top = [], bottom = [];
    for (let i = 0; i < segments; i++) {
      const a = i / segments * Math.PI * 2;
      top.push([cx + Math.cos(a) * radius, topY, cz + Math.sin(a) * radius]);
      bottom.push([cx + Math.cos(a) * radius, bottomY, cz + Math.sin(a) * radius]);
    }
    const cap = shadeColor(color, 1.13);
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      triangle(topCenter, top[i], top[j], cap);
      triangle(bottomCenter, bottom[j], bottom[i], shadeColor(color, .62));
      quad(bottom[i], bottom[j], top[j], top[i], shadeColor(color, .83 + .18 * Math.sin(i / segments * Math.PI * 2)));
    }
  }

  function addPlant(cx, baseY, cz, scale = 1, potColor = '#b87555') {
    const potH = .22 * scale;
    const potR = .15 * scale;
    addCylinder(cx, baseY + potH / 2, cz, potR, potH, potColor, 14);
    addCylinder(cx, baseY + potH + .012 * scale, cz, potR * .78, .025 * scale, '#493c30', 14);
    const stemBase = baseY + potH + .02 * scale;
    addCylinder(cx, stemBase + .23 * scale, cz, .018 * scale, .46 * scale, '#47734b', 8);
    const leaves = [
      [-.26, .47, .00], [.24, .52, .03], [-.08, .68, .18], [.12, .76, -.18],
      [-.30, .35, -.15], [.30, .39, -.13], [0, .88, .04]
    ];
    for (let i = 0; i < leaves.length; i++) {
      const [dx, dy, dz] = leaves[i];
      const root = [cx, stemBase + (.12 + (i % 3) * .075) * scale, cz];
      const tip = [cx + dx * scale, stemBase + dy * scale, cz + dz * scale];
      const side = [-dz * .105 * scale, .015 * scale, dx * .105 * scale];
      const p1 = [root[0] + side[0], root[1] + side[1], root[2] + side[2]];
      const p2 = [root[0] - side[0], root[1] - side[1], root[2] - side[2]];
      const p3 = [tip[0] + side[0] * .18, tip[1] - .035 * scale, tip[2] + side[2] * .18];
      quad(p1, tip, p3, p2, shadeColor(i % 2 ? '#57945a' : '#6da969', .9 + (i % 3) * .07));
    }
  }

  function buildOffice() {
    // Fully enclosed room shell: the player can look up, down and to either side
    // without seeing the clear-color background outside the room.
    const roomCenterZ = 1.25;
    addBox(0, -.13, roomCenterZ, 10.4, .26, 15.2, '#847c6d');       // floor
    addBox(0, 4.40, roomCenterZ, 10.4, .22, 15.2, '#aeb8b3');       // ceiling
    addBox(0, 2.13, -6.08, 10.4, 4.55, .22, '#aeb8b3');             // back wall
    addBox(0, 2.13, 8.58, 10.4, 4.55, .22, '#a8b2ae');              // front wall
    addBox(-5.08, 2.13, roomCenterZ, .22, 4.55, 14.8, '#929f9d');   // left wall
    addBox(5.08, 2.13, roomCenterZ, .22, 4.55, 14.8, '#9ca7a2');    // right wall

    // Skirting boards around the extended room.
    addBox(0, .13, -5.94, 10.1, .16, .08, '#766f60');
    addBox(0, .13, 8.43, 10.1, .16, .08, '#71695c');
    addBox(-4.96, .13, roomCenterZ, .07, .16, 14.4, '#71695c');
    addBox(4.96, .13, roomCenterZ, .07, .16, 14.4, '#71695c');

    // Ceiling light panels and subtle trim.
    addBox(-2.30, 4.255, .70, 1.35, .045, .72, '#e5e3d8');
    addBox(2.15, 4.255, .70, 1.35, .045, .72, '#e5e3d8');
    addBox(0, 4.255, -3.80, 1.15, .045, .55, '#d8ddd5');

    // Door on the back wall, shifted left so the monitor cannot cover it.
    const dx = -1.48, dz = -5.91;
    addBox(dx, 1.34, dz, 1.52, 2.68, .15, '#5d4534'); // frame
    addBox(dx, 1.34, dz + .09, 1.32, 2.49, .045, '#927052');
    addBox(dx, 1.34, dz + .12, 1.13, 2.30, .028, '#826044');
    addBox(dx, 1.90, dz + .145, .98, .055, .018, '#a98761');
    addBox(dx, .78, dz + .145, .98, .055, .018, '#a98761');
    addBox(dx - .53, 1.34, dz + .145, .055, 1.12, .018, '#a98761');
    addBox(dx + .53, 1.34, dz + .145, .055, 1.12, .018, '#a98761');
    addCylinder(dx + .43, 1.27, dz + .19, .052, .10, '#d8b977', 12);
    addBox(dx + .43, 1.27, dz + .25, .095, .025, .035, '#dfc895');
    addBox(dx, 2.82, dz + .16, .78, .20, .04, '#e1ddcf');

    // Wall decoration, now placed clear of the door and PC sightline.
    addBox(-3.55, 2.55, -5.93, .90, .64, .06, '#665d50');
    addBox(-3.55, 2.55, -5.89, .79, .53, .02, '#527d78');
    addBox(2.85, 2.58, -5.93, .72, .82, .06, '#d4d0c4');
    addBox(2.85, 2.58, -5.89, .61, .71, .02, '#b7c6bb');
    addBox(2.85, 2.58, -5.87, .05, .62, .012, '#8fa49a');

    // Desk: slightly wider to keep the monitor base and PC tower safely on top.
    addBox(0, .91, 1.75, 5.20, .17, 2.70, '#865f40');
    addBox(0, 1.00, 1.75, 5.13, .035, 2.63, '#a77b51');
    addBox(-2.20, .45, 2.48, .14, .88, .16, '#58493a');
    addBox(2.20, .45, 2.48, .14, .88, .16, '#58493a');
    addBox(-2.20, .45, 1.02, .14, .88, .16, '#58493a');
    addBox(2.20, .45, 1.02, .14, .88, .16, '#58493a');
    addBox(0, .54, 1.08, 2.5, .58, .12, '#715239');

    // Papers: decorative and intentionally non-interactive.
    addBox(-1.22, 1.035, 1.83, .94, .035, .72, '#e7e2d5', { rotationY: -.08 });
    addBox(-1.18, 1.055, 1.80, .85, .018, .64, '#f4f0e5', { rotationY: -.10 });
    addBox(-.92, 1.05, 1.96, .67, .02, .48, '#deded4', { rotationY: .09 });
    addBox(-1.18, 1.068, 1.82, .58, .009, .018, '#a9aaa2');
    addBox(-1.18, 1.068, 1.73, .52, .009, .018, '#b9b9b0');
    addBox(-1.18, 1.068, 1.64, .60, .009, .018, '#b9b9b0');

    // Coffee mug and saucer.
    addCylinder(-2.02, 1.045, 2.03, .17, .055, '#d8c8ad', 16);
    addCylinder(-2.02, 1.18, 2.03, .12, .25, '#e7e0d3', 16);
    addCylinder(-2.02, 1.31, 2.03, .112, .018, '#493a31', 16);
    addCylinder(-2.02, 1.18, 2.03, .15, .018, '#e6dfd1', 16);

    // A small potted plant on the desk, behind the papers.
    addPlant(-2.18, 1.018, .78, .72, '#b46f4d');

    // Keyboard and individual keycaps.
    addBox(.06, 1.045, 2.27, 1.43, .075, .52, '#c9c6bb', { rotationY: -.02 });
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 13; col++) {
        addBox(-.56 + col * .105, 1.091, 2.09 + row * .105, .073, .024, .065, '#e6e3d9');
      }
    }
    addBox(.06, 1.091, 2.49, .37, .018, .045, '#aaa79d');
    addBox(1.36, 1.055, 2.23, .24, .085, .34, '#d0cdc3');
    addBox(1.36, 1.101, 2.21, .018, .012, .13, '#999b97');

    // CRT monitor, adjusted so its foot sits flush on the desktop.
    const mx = MONITOR_CENTER_X;
    addBox(mx, 1.055, MONITOR_CENTER_Z, .52, .075, .46, '#aaa99f'); // base, bottom at desktop surface
    addBox(mx, 1.225, MONITOR_CENTER_Z, .17, .27, .18, '#b8b6aa'); // stand
    addBox(mx, 1.82, MONITOR_CENTER_Z, 1.83, 1.39, .59, '#b9b7aa'); // CRT body
    addBox(mx, 1.82, 1.097, 1.66, 1.21, .035, '#d1cec0'); // bezel front
    addBox(mx, 1.82, 1.121, 1.51, 1.04, .025, '#17282e'); // glass
    addBox(mx, 1.205, 1.125, 1.42, .105, .022, '#c4c0b1'); // lower bezel
    addCylinder(mx + .59, 1.205, 1.143, .030, .018, '#70a58c', 10);
    addCylinder(mx + .44, 1.205, 1.143, .022, .018, '#8d8d85', 10);
    addBox(mx - .42, 1.205, 1.143, .12, .03, .018, '#a6a396');

    // PC tower moved inward, with its full footprint over the desk.
    const tx = 2.20;
    const towerZ = 1.00;
    addBox(tx, 1.4875, towerZ, .58, .94, .88, '#aead9f'); // bottom flush with desktop
    addBox(tx, 1.4875, towerZ + .45, .50, .85, .035, '#c9c6b8');
    addBox(tx, 1.83, towerZ + .474, .32, .035, .014, '#777c78');
    addBox(tx, 1.69, towerZ + .474, .32, .025, .014, '#777c78');
    addBox(tx, 1.56, towerZ + .474, .32, .025, .014, '#777c78');
    addCylinder(tx + .18, 1.237, towerZ + .476, .034, .018, '#74a98e', 10);
    addBox(tx - .18, 1.237, towerZ + .476, .08, .03, .014, '#7b7f79');

    // Larger floor plant in the left-hand corner adds life when looking around.
    addPlant(-4.10, 0.0, -3.10, 1.45, '#a85f43');
  }

  buildOffice();

  // A clean, textured 2D desktop is mapped onto the physical CRT glass.
  // This replaces the old stack of tiny colored boxes that looked like a broken icon.
  function makeMonitorArtwork() {
    const c = document.createElement('canvas');
    c.width = 640; c.height = 440;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 640, 440);
    bg.addColorStop(0, '#153e5e'); bg.addColorStop(.52, '#176477'); bg.addColorStop(1, '#102f50');
    g.fillStyle = bg; g.fillRect(0, 0, 640, 440);
    g.fillStyle = 'rgba(110,220,207,.12)';
    g.beginPath(); g.moveTo(420, 0); g.lineTo(640, 0); g.lineTo(640, 440); g.lineTo(520, 440); g.closePath(); g.fill();
    g.fillStyle = 'rgba(178,240,226,.10)'; g.beginPath(); g.arc(515, 175, 150, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(9,28,47,.18)'; g.beginPath(); g.moveTo(0, 370); g.lineTo(370, 165); g.lineTo(640, 330); g.lineTo(640, 440); g.lineTo(0, 440); g.fill();

    const rounded = (x, y, w, h, r) => {
      g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath();
    };
    // Desktop icons in a neat left column.
    const apps = [
      ['W', 'WorkTasks', '#4b91c6'], ['◎', 'WebBrowser', '#269b91'],
      ['◉', 'SecurityCam', '#647f9a'], ['✉', 'MailBox', '#be8058']
    ];
    apps.forEach(([glyph, label, color], i) => {
      const y = 31 + i * 91;
      g.fillStyle = 'rgba(4,18,29,.18)'; rounded(24, y+3, 54, 54, 10); g.fill();
      const grad = g.createLinearGradient(24, y, 78, y+54);
      grad.addColorStop(0, color); grad.addColorStop(1, '#1e4058');
      g.fillStyle = grad; rounded(24, y, 54, 54, 10); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; rounded(24, y, 54, 54, 10); g.stroke();
      g.fillStyle = '#fff'; g.font = 'bold 27px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(glyph, 51, y+27);
      g.fillStyle = '#f1f7f7'; g.font = '13px Arial'; g.textBaseline = 'alphabetic'; g.fillText(label, 51, y+72);
    });

    // Welcome panel, restrained and readable at the small CRT viewing size.
    g.fillStyle = 'rgba(8,25,39,.79)'; rounded(142, 105, 465, 236, 16); g.fill();
    g.strokeStyle = 'rgba(200,241,234,.25)'; g.lineWidth = 2; rounded(142, 105, 465, 236, 16); g.stroke();
    g.fillStyle = '#80dec8'; g.font = 'bold 15px Arial'; g.textAlign = 'left'; g.fillText('OFFICEOS 2000  /  PERSONAL DESKTOP', 174, 145);
    // Better-defined BOSS BUFFER mark.
    g.fillStyle = '#75d9c1'; rounded(174, 169, 57, 57, 12); g.fill();
    g.fillStyle = '#153b42'; g.font = 'bold 31px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B', 202.5, 198);
    g.fillStyle = '#f1f8f6'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = 'bold 32px Arial'; g.fillText('BOSS BUFFER', 247, 199);
    g.fillStyle = '#c2d9d9'; g.font = '16px Arial'; g.fillText('Your workspace is ready.', 175, 257);
    g.fillStyle = '#8edcca'; g.font = 'bold 13px Arial'; g.fillText('PRESS E TO OPEN YOUR COMPUTER', 175, 293);
    g.fillStyle = '#9bb8bf'; g.font = '12px Arial'; g.fillText('Have a productive day. Probably.', 175, 319);

    // Classic pale taskbar.
    g.fillStyle = '#d5e0df'; g.fillRect(0, 404, 640, 36);
    const startGrad = g.createLinearGradient(7, 408, 7, 436); startGrad.addColorStop(0, '#a2e8c7'); startGrad.addColorStop(1, '#64b996');
    g.fillStyle = startGrad; rounded(8, 408, 78, 27, 5); g.fill();
    g.strokeStyle = '#668f80'; rounded(8, 408, 78, 27, 5); g.stroke();
    g.fillStyle = '#123b32'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✦ Start', 47, 422);
    g.fillStyle = '#40545b'; g.textAlign = 'right'; g.font = '13px Arial'; g.fillText('09:15', 624, 422);

    // Subtle CRT scanlines; no harsh flicker or noise.
    g.fillStyle = 'rgba(0,0,0,.035)';
    for (let y = 0; y < 404; y += 4) g.fillRect(0, y, 640, 1);
    return c;
  }

  const monitorArtwork = makeMonitorArtwork();
  const screenProgram = createProgram(
    `attribute vec3 aPosition; attribute vec2 aUV;
     uniform mat4 uProjection; uniform mat4 uView; varying vec2 vUV;
     void main(){ gl_Position=uProjection*uView*vec4(aPosition,1.0); vUV=aUV; }`,
    `precision mediump float; varying vec2 vUV; uniform sampler2D uScreen;
     void main(){ gl_FragColor=texture2D(uScreen,vUV); }`
  );
  const screenAttrib = {
    position: gl.getAttribLocation(screenProgram, 'aPosition'),
    uv: gl.getAttribLocation(screenProgram, 'aUV')
  };
  const screenUniform = {
    projection: gl.getUniformLocation(screenProgram, 'uProjection'),
    view: gl.getUniformLocation(screenProgram, 'uView'),
    texture: gl.getUniformLocation(screenProgram, 'uScreen')
  };
  const screenBuffer = gl.createBuffer();
  const sx0 = MONITOR_CENTER_X - .725, sx1 = MONITOR_CENTER_X + .725;
  const sy0 = 1.31, sy1 = 2.33, sz = 1.139;
  const screenVertices = new Float32Array([
    sx0, sy1, sz, 0, 1,   sx1, sy1, sz, 1, 1,   sx1, sy0, sz, 1, 0,
    sx0, sy1, sz, 0, 1,   sx1, sy0, sz, 1, 0,   sx0, sy0, sz, 0, 0
  ]);
  gl.bindBuffer(gl.ARRAY_BUFFER, screenBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, screenVertices, gl.STATIC_DRAW);
  const screenTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, screenTexture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, monitorArtwork);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  const interleaved = new Float32Array(positions.length / 3 * 6);
  for (let i = 0, j = 0; i < positions.length; i += 3, j += 6) {
    interleaved[j] = positions[i];
    interleaved[j + 1] = positions[i + 1];
    interleaved[j + 2] = positions[i + 2];
    interleaved[j + 3] = colors[i];
    interleaved[j + 4] = colors[i + 1];
    interleaved[j + 5] = colors[i + 2];
  }
  gl.bufferData(gl.ARRAY_BUFFER, interleaved, gl.STATIC_DRAW);
  const vertexCount = positions.length / 3;

  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2);
    const nf = 1 / (near - far);
    const out = new Float32Array(16);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = 2 * far * near * nf;
    return out;
  }

  function normalize(v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }
  function cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
  function dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }

  function lookAt(eye, center, up) {
    const z = normalize([eye[0]-center[0], eye[1]-center[1], eye[2]-center[2]]);
    const x = normalize(cross(up, z));
    const y = cross(z, x);
    const out = new Float32Array(16);
    out[0] = x[0]; out[1] = y[0]; out[2] = z[0]; out[3] = 0;
    out[4] = x[1]; out[5] = y[1]; out[6] = z[1]; out[7] = 0;
    out[8] = x[2]; out[9] = y[2]; out[10] = z[2]; out[11] = 0;
    out[12] = -dot(x, eye); out[13] = -dot(y, eye); out[14] = -dot(z, eye); out[15] = 1;
    return out;
  }

  function getCamera() {
    const baseEye = [0, 1.62, PLAYER_Z];
    const closeEye = [MONITOR_CENTER_X, 1.82, 2.35];
    const progress = state.computerProgress;
    const eye = [
      lerp(baseEye[0], closeEye[0], progress),
      lerp(baseEye[1], closeEye[1], progress),
      lerp(baseEye[2], closeEye[2], progress)
    ];
    const lookDir = normalize([
      Math.sin(state.yaw) * Math.cos(state.pitch),
      Math.sin(state.pitch),
      -Math.cos(state.yaw) * Math.cos(state.pitch)
    ]);
    const closeDir = [0, 0, -1];
    const direction = normalize([
      lerp(lookDir[0], closeDir[0], progress),
      lerp(lookDir[1], closeDir[1], progress),
      lerp(lookDir[2], closeDir[2], progress)
    ]);
    const center = [eye[0] + direction[0], eye[1] + direction[1], eye[2] + direction[2]];
    return { eye, view: lookAt(eye, center, [0, 1, 0]) };
  }

  function resize() {
    state.width = Math.max(1, window.innerWidth);
    state.height = Math.max(1, window.innerHeight);
    state.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.floor(state.width * state.dpr));
    canvas.height = Math.max(1, Math.floor(state.height * state.dpr));
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;
    gl.viewport(0, 0, canvas.width, canvas.height);
    state.renderDirty = true;
  }

  const localized = (en, es) => window.BossBufferI18n?.getLanguage?.() === 'es' ? es : en;

  function showToast(message, duration = 1700) {
    ui.toast.textContent = message;
    ui.toast.classList.remove('hidden');
    state.toastUntil = performance.now() + duration;
  }

  function updatePointerUI() {
    game.classList.toggle('is-locked', state.locked);
    ui.crosshair.classList.toggle('hidden', !state.locked || state.computerMode);
    ui.resumeHint.classList.toggle('hidden', !state.started || state.locked || state.computerMode);
  }

  function requestMouseCapture() {
    if (!state.started || state.computerMode) return;
    try {
      const result = canvas.requestPointerLock();
      if (result && typeof result.catch === 'function') {
        result.catch(() => showToast(localized('MOUSE CAPTURE FAILED. CLICK TO TRY AGAIN.', 'NO SE PUDO CAPTURAR EL RATÓN. HAZ CLIC PARA REINTENTAR.')));
      }
    } catch (error) {
      showToast(localized('MOUSE CAPTURE FAILED. CLICK TO TRY AGAIN.', 'NO SE PUDO CAPTURAR EL RATÓN. HAZ CLIC PARA REINTENTAR.'));
    }
  }

  function setComputerMode(enabled) {
    if (enabled && (!state.locked || !isLookingAtMonitor())) return;
    state.computerMode = enabled;
    state.cameraZoomTarget = 0;
    state.computerProgressTarget = enabled ? 1 : 0;
    ui.lookHint.classList.add('hidden');
    ui.computerHint.classList.toggle('hidden', !enabled);
    if (enabled) {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      showToast(localized('OFFICEOS CONNECTED', 'OFFICEOS CONECTADO'));
    } else {
      window.dispatchEvent(new Event('bossbuffer:officeos-hidden'));
      showToast(localized('RETURNING TO OFFICE', 'VOLVIENDO A LA OFICINA'));
      requestMouseCapture();
    }
    updatePointerUI();
  }

  function isLookingAtMonitor() {
    return Math.abs(state.yaw - MONITOR_YAW) < .145 && Math.abs(state.pitch) < .25;
  }

  function updateUI(now) {
    const canUseComputer = state.started && state.locked && !state.computerMode && isLookingAtMonitor();
    ui.lookHint.classList.toggle('hidden', !canUseComputer);
    if (state.computerProgress > .91 && state.computerMode) {
      if (!state.osVisible) {
        state.osVisible = true;
        ui.osView.classList.remove('hidden');
        requestAnimationFrame(() => ui.osView.classList.add('visible'));
        window.dispatchEvent(new Event('bossbuffer:officeos-visible'));
      }
    } else {
      if (state.osVisible) {
        state.osVisible = false;
        ui.osView.classList.remove('visible');
      }
      if (state.computerProgress < .12) ui.osView.classList.add('hidden');
    }
    if (now > state.toastUntil) ui.toast.classList.add('hidden');

  }

  function drawMonitorScreen(projection, view) {
    gl.useProgram(screenProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, screenBuffer);
    gl.enableVertexAttribArray(screenAttrib.position);
    gl.enableVertexAttribArray(screenAttrib.uv);
    gl.vertexAttribPointer(screenAttrib.position, 3, gl.FLOAT, false, 20, 0);
    gl.vertexAttribPointer(screenAttrib.uv, 2, gl.FLOAT, false, 20, 12);
    gl.uniformMatrix4fv(screenUniform.projection, false, projection);
    gl.uniformMatrix4fv(screenUniform.view, false, view);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, screenTexture);
    gl.uniform1i(screenUniform.texture, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function render() {
    const camera = getCamera();
    const fov = lerp(58, 37, state.cameraZoom) * Math.PI / 180;
    const projection = perspective(fov, canvas.width / canvas.height, .06, 100);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.enableVertexAttribArray(attrib.position);
    gl.enableVertexAttribArray(attrib.color);
    gl.vertexAttribPointer(attrib.position, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(attrib.color, 3, gl.FLOAT, false, 24, 12);
    gl.uniformMatrix4fv(uniform.projection, false, projection);
    gl.uniformMatrix4fv(uniform.view, false, camera.view);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    drawMonitorScreen(projection, camera.view);
  }

  function tick(now) {
    const beforeYaw = state.yaw, beforePitch = state.pitch;
    const beforeCameraZoom = state.cameraZoom, beforeComputerProgress = state.computerProgress;
    state.yaw = lerp(state.yaw, state.targetYaw, LOOK_SMOOTHING);
    state.pitch = lerp(state.pitch, state.targetPitch, LOOK_SMOOTHING);
    state.cameraZoom = lerp(state.cameraZoom, state.cameraZoomTarget, .18);
    state.computerProgress = lerp(state.computerProgress, state.computerProgressTarget, .12);
    if (Math.abs(state.cameraZoom - state.cameraZoomTarget) < .001) state.cameraZoom = state.cameraZoomTarget;
    if (Math.abs(state.computerProgress - state.computerProgressTarget) < .001) state.computerProgress = state.computerProgressTarget;
    if (Math.abs(beforeYaw - state.yaw) > .00005 || Math.abs(beforePitch - state.pitch) > .00005 ||
        Math.abs(beforeCameraZoom - state.cameraZoom) > .00005 ||
        Math.abs(beforeComputerProgress - state.computerProgress) > .00005) state.renderDirty = true;
    if (state.renderDirty) {
      render();
      state.renderDirty = false;
    }
    updateUI(now);
    requestAnimationFrame(tick);
  }

  // Pointer lock hides the operating-system cursor. The single HTML reticle is
  // displayed only while captured, so the two-crosshair issue cannot occur.
  document.addEventListener('pointerlockchange', () => {
    state.locked = document.pointerLockElement === canvas;
    if (!state.locked) state.cameraZoomTarget = 0;
    updatePointerUI();
    if (state.locked) {
      ui.helpPanel.classList.add('closed');
      showToast(localized('MOUSE CAPTURED · MOVE TO LOOK', 'RATÓN CAPTURADO · MUEVE PARA MIRAR'), 1300);
    } else if (state.started && !state.computerMode) {
      ui.helpPanel.classList.add('closed');
    }
  });

  document.addEventListener('pointerlockerror', () => {
    showToast(localized('MOUSE CAPTURE FAILED — CLICK TO TRY AGAIN', 'ERROR AL CAPTURAR EL RATÓN — HAZ CLIC PARA REINTENTAR'));
  });

  document.addEventListener('mousemove', (event) => {
    if (!state.locked || state.computerMode) return;
    state.targetYaw = clamp(state.targetYaw + event.movementX * MOUSE_SENSITIVITY_X, -YAW_LIMIT, YAW_LIMIT);
    state.targetPitch = clamp(state.targetPitch - event.movementY * MOUSE_SENSITIVITY_Y, PITCH_LIMIT_DOWN, PITCH_LIMIT_UP);
  }, { passive: true });

  ui.enterButton.addEventListener('click', () => {
    state.started = true;
    ui.boot.classList.add('done');
    if (window.BossBufferDay) window.BossBufferDay.startDay(1);
    window.BossBufferAudio?.startMusic();
    requestMouseCapture();
  });
  ui.resumeButton.addEventListener('click', requestMouseCapture);
  canvas.addEventListener('click', () => {
    if (state.started && !state.locked && !state.computerMode) requestMouseCapture();
  });

  window.addEventListener('keydown', (event) => {
    if (state.dayFinished) return;
    if (event.target && event.target.closest && event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const key = event.key.toLowerCase();
    if (key === 'c') {
      event.preventDefault();
      if (!state.computerMode && state.locked && !event.repeat) {
        state.cameraZoomTarget = 1;
      }
      return;
    }
    if (key === 'e' && !event.repeat) {
      event.preventDefault();
      if (state.computerMode) {
        setComputerMode(false);
      } else if (state.locked && isLookingAtMonitor()) {
        setComputerMode(true);
      } else if (!state.locked) {
        showToast(localized('CLICK TO CAPTURE THE MOUSE FIRST', 'HAZ CLIC PARA CAPTURAR EL RATÓN'));
      } else {
        showToast(localized('LOOK TOWARDS THE MONITOR', 'MIRA HACIA EL MONITOR'));
      }
    }
    if (event.key === 'Escape' && state.computerMode) setComputerMode(false);
  });

  window.addEventListener('keyup', (event) => {
    if (event.key.toLowerCase() === 'c') {
      state.cameraZoomTarget = 0;
    }
  });
  window.addEventListener('blur', () => {
    state.cameraZoomTarget = 0;
  });

  window.addEventListener('bossbuffer:day-complete', () => {
    state.dayFinished = true;
    state.cameraZoomTarget = 0;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    updatePointerUI();
  });

  window.addEventListener('bossbuffer:new-day', () => {
    state.dayFinished = false;
    if (!state.computerMode) requestMouseCapture();
  });

  ui.dismissHelp.addEventListener('click', () => ui.helpPanel.classList.add('closed'));
  window.addEventListener('resize', resize);

  resize();
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(.11, .14, .15, 1);
  tick(performance.now());
})();
