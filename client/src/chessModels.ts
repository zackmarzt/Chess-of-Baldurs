import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BISHOP, KING, KNIGHT, PAWN, QUEEN, ROOK } from "./chess";

// One unit is one square. Turned profiles run from the foot to the finial.
export function carve(type: number, enemy: boolean) {
  const parts: T.BufferGeometry[] = [];
  const body = enemy ? 0x422332 : 0xffe4ae;
  const trim = enemy ? 0xe47845 : 0xb16c21;
  const gem = enemy ? 0xff2746 : 0x12aa81;

  function add(shape: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    geo.deleteAttribute("uv");
    geo.translate(x, y, z);
    const c = new T.Color(color);
    const colors = new T.BufferAttribute(new Float32Array(geo.getAttribute("position").count * 3), 3);
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, c.r, c.g, c.b);
    geo.setAttribute("color", colors);
    parts.push(geo);
  }
  function turn(...profile: [number, number][]) {
    add(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        24,
      ),
      body,
    );
  }
  function ring(y: number, r: number, width = 0.018) {
    add(new T.TorusGeometry(r, width, 6, 32).rotateX(Math.PI / 2), trim, 0, y);
  }
  turn(
    [0.31, 0],
    [0.36, 0.035],
    [0.36, 0.09],
    [0.33, 0.12],
    [0.29, 0.13],
    [0.3, 0.17],
    [0.25, 0.2],
    [0.2, 0.23],
    [0.14, 0.32],
    [0.115, 0.46],
    [0.15, 0.49],
    [0.22, 0.51],
    [0.22, 0.55],
    [0, 0.56],
  );
  ring(0.1, 0.35);
  ring(0.52, 0.215);
  switch (type) {
    case PAWN:
      add(new T.SphereGeometry(0.235, 24, 16), body, 0, 0.75);
      break;
    case ROOK:
      turn([0.27, 0.18], [0.23, 0.6], [0.33, 0.68], [0.33, 0.83], [0, 0.83]);
      ring(0.72, 0.33);
      for (let i = 0; i < 6; i++) {
        add(
          new T.BoxGeometry(0.17, 0.17, 0.13).translate(0, 0.89, 0.26).rotateY((i * Math.PI) / 3),
          body,
        );
      }
      add(new T.CylinderGeometry(0.19, 0.19, 0.015, 24), 0x281612, 0, 0.836);
      break;
    case KNIGHT: {
      const horse = new T.Shape();
      horse.moveTo(-0.29, 0.3);
      horse.quadraticCurveTo(-0.38, 0.75, -0.13, 1.02);
      horse.lineTo(-0.14, 1.19);
      horse.lineTo(0.02, 1.07);
      horse.lineTo(0.15, 1.03);
      horse.lineTo(0.36, 0.78);
      horse.lineTo(0.29, 0.66);
      horse.lineTo(0.04, 0.77);
      horse.quadraticCurveTo(0.01, 0.57, 0.24, 0.32);
      horse.closePath();
      add(
        new T.ExtrudeGeometry(horse, {
          depth: 0.21,
          bevelThickness: 0.05,
          bevelSize: 0.038,
          bevelSegments: 2,
        }).translate(0, 0, -0.105),
        body,
      );
      for (const side of [-1, 1]) {
        add(new T.SphereGeometry(0.045, 10, 8), gem, 0.085, 0.965, side * 0.155);
      }
      for (let i = 0; i < 5; i++) {
        add(
          new T.BoxGeometry(0.12, 0.046, 0.27).rotateZ(-0.4),
          trim,
          -0.31 + i * i * 0.007,
          0.55 + i * 0.107,
        );
      }
      break;
    }
    case BISHOP:
      turn([0.12, 0.54], [0.23, 0.68], [0.235, 0.79], [0.18, 0.92], [0, 1.15]);
      add(new T.TorusGeometry(0.22, 0.024, 6, 24).rotateX(1.57).rotateZ(0.65), trim, 0, 0.81);
      add(new T.SphereGeometry(0.065), trim, 0, 1.14);
      break;
    case QUEEN:
      turn([0.17, 0.54], [0.14, 0.72], [0.31, 0.95], [0.26, 0.98], [0, 0.9]);
      ring(0.94, 0.3);
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        add(
          new T.ConeGeometry(0.11, 0.29, 5).rotateX(0.34).translate(0, 1, 0.29).rotateY(angle),
          trim,
        );
        add(
          new T.SphereGeometry(0.043, 10, 8),
          body,
          0.34 * Math.sin(angle),
          1.15,
          0.34 * Math.cos(angle),
        );
      }
      add(new T.OctahedronGeometry(0.14), gem, 0, 1);
      break;
    case KING:
      turn([0.16, 0.54], [0.15, 0.67], [0.3, 0.83], [0.3, 0.92], [0.16, 0.99], [0, 1]);
      ring(0.88, 0.3, 0.032);
      add(new T.BoxGeometry(0.115, 0.46, 0.115), body, 0, 1.18);
      add(new T.BoxGeometry(0.44, 0.115, 0.115), body, 0, 1.25);
      add(new T.OctahedronGeometry(0.093), gem, 0, 1.25, 0.057);
  }
  const geometry = mergeGeometries(parts);
  if (type === PAWN) geometry.scale(0.81, 0.8, 0.81);
  if (type === KING) geometry.scale(1, 0.9, 1);
  if (type === KNIGHT && enemy) geometry.rotateY(Math.PI);
  return geometry;
}
