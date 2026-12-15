import * as T from "three";
import { carve } from "./chessModels";

export interface Figure {
  id: string;
  sq: number;
  piece: number;
  raised: boolean;
}

// Deterministic grain, knot lines and worn edges, baked once for both armies.
function timber() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  let seed = 79;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 64; i++) {
    ctx.save();
    ctx.translate((i % 8) * 128, (i >> 3) * 128);
    ctx.beginPath();
    ctx.rect(0, 0, 128, 128);
    ctx.clip();
    ctx.fillStyle = (i + (i >> 3)) % 2 ? "#365044" : "#bc8c58";
    ctx.fillRect(0, 0, 128, 128);
    const knot = random() * 170;
    for (let j = 0; j < 155; j++) {
      const y = random() * 140 - 6;
      ctx.beginPath();
      for (let x = 0; x <= 128; x += 4) {
        const ripple =
          Math.sin(x * 0.047 + y * 0.09) * 2 +
          7 * Math.exp(-((x - knot) ** 2) / 440) * Math.cos(y * 0.067);
        ctx.lineTo(x, y + ripple + random());
      }
      ctx.strokeStyle = random() > 0.4 ? "#19090219" : "#ffdf9513";
      ctx.stroke();
    }
    ctx.strokeStyle = "#1a0a07aa";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 128, 128);
    ctx.strokeStyle = "#ffe99e50";
    ctx.lineWidth = 1;
    ctx.strokeRect(3, 3, 122, 122);
    ctx.restore();
  }
  // A compass cut into the four central squares.
  ctx.save();
  ctx.translate(512, 512);
  ctx.strokeStyle = "#2e140890";
  ctx.lineWidth = 2;
  for (const radius of [51, 57, 72]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, 2 * Math.PI);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(-8, 19);
    ctx.lineTo(0, i % 2 ? 44 : 84);
    ctx.lineTo(8, 19);
    ctx.closePath();
    ctx.fillStyle = "#31160265";
    ctx.fill();
    ctx.stroke();
    ctx.rotate(Math.PI / 8);
  }
  ctx.restore();
  const shade = ctx.createRadialGradient(455, 500, 170, 512, 512, 740);
  shade.addColorStop(0, "#2b0d0000");
  shade.addColorStop(1, "#18080183");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1024, 1024);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function createTable(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4.55, 4.55, 4, -4, 0.1, 50);
  const wood = timber();
  const walnut = new T.MeshStandardMaterial({ color: 0x542913 });
  const brass = new T.MeshStandardMaterial({ color: 0xe4a855, metalness: 0.4, roughness: 0.36 });
  const tiles = new T.MeshStandardMaterial({ map: wood, roughness: 0.78 });
  const enamel = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 });
  const cube = new T.BoxGeometry();
  const stud = new T.OctahedronGeometry(0.15);
  function box(mat: T.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
    const mesh = new T.Mesh(cube, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  box(walnut, 8.8, 0.29, 8.8, 0, -0.19, 0);
  box(brass, 8.83, 0.045, 8.83, 0, -0.24, 0);
  box(walnut, 8.9, 0.085, 8.9, 0, -0.34, 0);
  box(tiles, 8, 0.06, 8, 0, -0.03, 0);
  for (const s of [-1, 1]) {
    for (const edge of [4.03, 4.31]) {
      box(brass, 8.65, 0.055, 0.035, 0, -0.019, s * edge);
      box(brass, 0.035, 0.055, 8.65, s * edge, -0.019, 0);
    }
    for (const t of [-1, 1]) {
      const pin = new T.Mesh(stud, brass);
      pin.position.set(s * 4.17, 0, t * 4.17);
      scene.add(pin);
    }
  }

  const marks = new T.InstancedMesh(stud, brass, 32);
  for (let i = 0; i < 8; i++) {
    const offset = i - 3.5;
    for (let side = 0; side < 4; side++) {
      const m = new T.Matrix4().makeScale(0.78, 0.32, 0.48);
      m.setPosition(offset, -0.025, 4.17);
      marks.setMatrixAt(
        i * 4 + side,
        m.premultiply(new T.Matrix4().makeRotationY((side * Math.PI) / 2)),
      );
    }
  }
  scene.add(marks);
  const flame = new T.DirectionalLight(0xffe2b5, 1.95);
  flame.position.set(-4, 7, 3);
  flame.castShadow = true;
  flame.shadow.mapSize.set(1024, 1024);
  Object.assign(flame.shadow.camera, { left: -6, right: 6, bottom: -6, top: 6, near: 0.1, far: 21 });
  flame.shadow.normalBias = 0.015;
  const rim = new T.DirectionalLight(0x86fcdc, 2.2);
  rim.position.set(3, 2, -6);
  const glow = new T.PointLight(0xff962d, 13, 8);
  glow.position.set(-4, 2, -2);
  scene.add(flame, rim, glow, new T.HemisphereLight(0xffedda, 0x996655, 0.92));

  const models = new Map<number, T.BufferGeometry>();
  const actors = new Map<string, T.Mesh>();
  const render = () => renderer.render(scene, camera);
  const resize = new ResizeObserver(() => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    render();
  });
  resize.observe(canvas);
  let frame = 0;
  return {
    pick(clientX: number, clientY: number) {
      const bounds = canvas.getBoundingClientRect();
      const point = new T.Vector2(
        (2 * (clientX - bounds.left)) / bounds.width - 1,
        1 - (2 * (clientY - bounds.top)) / bounds.height,
      );
      const ray = new T.Raycaster();
      ray.setFromCamera(point, camera);
      const hit = ray.intersectObjects([...actors.values()], false)[0];
      return hit?.object.userData.sq as number | undefined;
    },
    update(figures: Figure[], angle: number, height: number) {
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.position.set(0, 0.35 + 15 * Math.cos(angle), 15 * Math.sin(angle));
      camera.lookAt(0, 0.35, 0);
      camera.updateProjectionMatrix();
      cancelAnimationFrame(frame);
      for (const [id, mesh] of actors) {
        if (!figures.some((f) => f.id === id)) {
          scene.remove(mesh);
          actors.delete(id);
        }
      }
      const moves: { mesh: T.Mesh; start: T.Vector3; end: T.Vector3 }[] = [];
      for (const { id, piece, sq, raised } of figures) {
        let model = models.get(piece);
        if (!model) {
          model = carve(Math.abs(piece), piece < 0);
          models.set(piece, model);
        }
        const end = new T.Vector3((sq & 7) - 3.5, raised ? 0.15 : 0, (sq >> 3) - 3.5);
        const actor = actors.get(id);
        if (actor) {
          actor.userData.sq = sq;
          actor.geometry = model;
          if (!actor.position.equals(end))
            moves.push({ mesh: actor, start: actor.position.clone(), end });
        } else {
          const mesh = new T.Mesh(model, enamel);
          mesh.userData.sq = sq;
          mesh.castShadow = true;
          mesh.position.copy(end);
          actors.set(id, mesh);
          scene.add(mesh);
        }
      }
      const begin = performance.now();
      const animate = moves.length > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      function tick() {
        const t = animate ? Math.min(1, (performance.now() - begin) / 235) : 1;
        for (const { mesh, start, end } of moves) {
          mesh.position.lerpVectors(start, end, t * t * (3 - 2 * t));
          if (t < 1 && start.distanceTo(end) > 0.3) mesh.position.y += 0.32 * Math.sin(Math.PI * t);
        }
        render();
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      tick();
    },
    dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      for (const resource of [
        marks,
        wood,
        walnut,
        brass,
        tiles,
        enamel,
        cube,
        stud,
        ...models.values(),
        flame.shadow,
        renderer,
      ]) {
        resource.dispose();
      }
    },
  };
}
