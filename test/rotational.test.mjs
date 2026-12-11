import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const R = require("../lib.js");
const close = (got, want, tol, label) =>
  assert.ok(Math.abs(got - want) <= tol, `${label}: got ${got}, expected ${want}`);

test("moments of inertia of the standard shapes", () => {
  close(R.inertia("point", { m: 2, r: 3 }), 18, 1e-12, "point mass m r squared");
  close(R.inertia("disc", { m: 2, r: 3 }), 9, 1e-12, "solid disc half m r squared");
  close(R.inertia("hoop", { m: 2, r: 3 }), 18, 1e-12, "hoop m r squared");
  close(R.inertia("sphereSolid", { m: 2, r: 3 }), 2 / 5 * 18, 1e-12, "solid sphere");
  close(R.inertia("sphereShell", { m: 2, r: 3 }), 2 / 3 * 18, 1e-12, "hollow sphere");
  close(R.inertia("rodCenter", { m: 6, L: 2 }), 2, 1e-12, "rod about its centre");
  close(R.inertia("rodEnd", { m: 6, L: 2 }), 8, 1e-12, "rod about one end");
  close(R.inertia("plate", { m: 12, a: 2, b: 4 }), 20, 1e-12, "rectangular plate");
  close(R.inertia("custom", { I: 7 }), 7, 1e-12, "a known I");
});

test("the rod about its end is four times the rod about its centre", () => {
  const centre = R.inertia("rodCenter", { m: 5, L: 3 });
  const end = R.inertia("rodEnd", { m: 5, L: 3 });
  close(end, 4 * centre, 1e-12, "the factor is four");
});

test("the parallel axis theorem", () => {
  const Icm = R.inertia("disc", { m: 2, r: 1 });
  close(R.parallelAxis(Icm, 2, 3), Icm + 18, 1e-12, "shifted 3 m from the centre");
  close(R.parallelAxis(Icm, 2, 0), Icm, 1e-12, "no shift, no change");
});

test("torque, angular acceleration, momentum, energy, work and power", () => {
  close(R.torque(4, 3), 12, 1e-12, "tau = I alpha");
  close(R.angularAccel(12, 4), 3, 1e-12, "alpha = tau / I");
  close(R.angularMomentum(4, 5), 20, 1e-12, "L = I omega");
  close(R.rotKE(4, 5), 50, 1e-12, "half I omega squared");
  close(R.rotWork(6, 2), 12, 1e-12, "W = tau theta");
  close(R.rotPower(6, 5), 30, 1e-12, "P = tau omega");
});

test("a solid sphere rolling down a 30 degree slope", () => {
  const out = R.rollingIncline("sphereSolid", { m: 2, r: 0.1 }, 30, 5);
  close(out.a, (9.8 * 0.5) / 1.4, 1e-12, "a = g sin theta / (1 + 2/5)");
  close(out.v, Math.sqrt(2 * out.a * 5), 1e-9, "v from the kinematics");
  close(out.omega, out.v / 0.1, 1e-9, "rolling without slipping");
  close(out.keLinear + out.keRot, 2 * 9.8 * 5 * 0.5, 1e-9, "energy from the drop");
});

test("a hoop is slower than a disc which is slower than a solid sphere", () => {
  const hoop = R.rollingIncline("hoop", { m: 1, r: 0.2 }, 20, 3).a;
  const disc = R.rollingIncline("disc", { m: 1, r: 0.2 }, 20, 3).a;
  const sphere = R.rollingIncline("sphereSolid", { m: 1, r: 0.2 }, 20, 3).a;
  assert.ok(hoop < disc && disc < sphere, `expected hoop < disc < sphere, got ${hoop}, ${disc}, ${sphere}`);
  close(hoop, (9.8 * Math.sin(20 * Math.PI / 180)) / 2, 1e-12, "a hoop has k = 1");
  close(sphere, (9.8 * Math.sin(20 * Math.PI / 180)) / 1.4, 1e-12, "a solid sphere has k = 2/5");
});

test("shapes that cannot roll are refused", () => {
  assert.throws(() => R.rollingIncline("rodCenter", { m: 1, L: 1 }, 30, 2), /مش بيتدحرج/);
  assert.throws(() => R.rollingIncline("nope", { m: 1 }, 30, 2), /مش بيتدحرج/);
});

test("bad input is refused with a reason", () => {
  assert.throws(() => R.inertia("disc", { m: 0, r: 1 }), /أكبر من صفر/);
  assert.throws(() => R.inertia("disc", { m: 1 }), /أكبر من صفر/, "missing radius");
  assert.throws(() => R.inertia("nope", { m: 1 }), /شكل غير معروف/);
  assert.throws(() => R.parallelAxis(0, 1, 2), /أكبر من صفر/);
  assert.throws(() => R.torque(0, 1), /أكبر من صفر/);
  assert.throws(() => R.rotKE(1, NaN), /مش رقم/);
  assert.throws(() => R.rollingIncline("disc", { m: 1, r: 1 }, 0, 2), /بين 0 و 90/);
  assert.throws(() => R.rollingIncline("disc", { m: 1, r: 1 }, 90, 2), /بين 0 و 90/);
});

test("rolling energy balances over 200 seeded shapes and slopes", () => {
  let seed = 12321;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const shapes = ["disc", "hoop", "sphereSolid", "sphereShell"];
  for (let i = 0; i < 200; i += 1) {
    const shape = shapes[Math.floor(rnd() * shapes.length)];
    const m = 0.5 + rnd() * 10, r = 0.05 + rnd() * 0.5;
    const theta = 5 + rnd() * 80, L = 0.5 + rnd() * 10;
    const out = R.rollingIncline(shape, { m, r }, theta, L);
    const drop = m * 9.8 * L * Math.sin(theta * Math.PI / 180);
    close(out.keLinear + out.keRot, drop, 1e-9 * Math.max(1, drop), `energy for ${shape}`);
    close(out.a, (9.8 * Math.sin(theta * Math.PI / 180)) / (1 + out.I / (m * r * r)), 1e-12, "acceleration relation");
  }
});
