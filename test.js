const R = require('./lib.js');
const a = require('assert');
const close = (x, y, e) => a.ok(Math.abs(x - y) < (e || 1e-12), x + ' != ' + y);

// known moments of inertia
close(R.inertia('point', { m: 2, r: 3 }), 18);
close(R.inertia('rodCenter', { m: 3, L: 2 }), 3 * 4 / 12);
close(R.inertia('rodEnd', { m: 3, L: 2 }), 3 * 4 / 3);
close(R.inertia('disc', { m: 4, r: 0.5 }), 0.5);
close(R.inertia('hoop', { m: 4, r: 0.5 }), 1);
close(R.inertia('sphereSolid', { m: 4, r: 0.5 }), 0.4);
close(R.inertia('sphereShell', { m: 4, r: 0.5 }), 2 / 3);
close(R.inertia('plate', { m: 6, a: 2, b: 2 }), 6 * 8 / 12);
close(R.inertia('custom', { I: 7.5 }), 7.5);

// validation
a.throws(() => R.inertia('disc', { m: 0, r: 1 }));
a.throws(() => R.inertia('disc', { m: 1, r: -1 }));
a.throws(() => R.inertia('nope', { m: 1, r: 1 }));
a.throws(() => R.inertia('rodCenter', { m: 1 }));

// parallel axis: rod about the end = centre + m (L/2)^2
const Ic = R.inertia('rodCenter', { m: 3, L: 2 });
close(R.parallelAxis(Ic, 3, 1), R.inertia('rodEnd', { m: 3, L: 2 }));

// torque, angular momentum, energy, work, power
close(R.torque(2, 3), 6);
close(R.angularAccel(6, 2), 3);
close(R.angularMomentum(2, 5), 10);
close(R.rotKE(2, 5), 25);
close(R.rotWork(4, 3), 12);
close(R.rotPower(4, 3), 12);
a.throws(() => R.angularAccel(1, 0));

// rolling: a = g sin(theta)/(1+k), with the textbook values
const g = 9.81, th = 30, sinT = 0.5;
close(R.rollingIncline('sphereSolid', { m: 2, r: 0.1 }, th, 5, g).a, g * sinT / 1.4);
close(R.rollingIncline('disc', { m: 2, r: 0.1 }, th, 5, g).a, g * sinT / 1.5);
close(R.rollingIncline('hoop', { m: 2, r: 0.1 }, th, 5, g).a, g * sinT / 2);
// the solid sphere always beats the disc, and the disc beats the hoop
a.ok(R.rollingIncline('sphereSolid', { m: 1, r: 1 }, 20, 3).a > R.rollingIncline('disc', { m: 1, r: 1 }, 20, 3).a);
a.ok(R.rollingIncline('disc', { m: 1, r: 1 }, 20, 3).a > R.rollingIncline('hoop', { m: 1, r: 1 }, 20, 3).a);
// a rod cannot roll
a.throws(() => R.rollingIncline('rodCenter', { m: 1, L: 1 }, 20, 3));

// random checks: kinematics and energy conservation
let seed = 4242;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const rollables = ['disc', 'hoop', 'sphereSolid', 'sphereShell'];
for (let i = 0; i < 400; i++) {
  const shape = rollables[Math.floor(rnd() * rollables.length)];
  const m = 0.1 + rnd() * 20, r = 0.01 + rnd() * 2;
  const theta = 1 + rnd() * 88, L = 0.1 + rnd() * 50;
  const out = R.rollingIncline(shape, { m, r }, theta, L);
  close(out.energyError, 0, 1e-9);                 // m g h = ½ m v² + ½ I ω²
  close(out.v, Math.sqrt(2 * out.a * L), 1e-9);    // v² = 2 a s
  close(0.5 * out.a * out.t * out.t, L, 1e-9);     // s = ½ a t²
  close(out.omega * r, out.v, 1e-9);               // v = ω r
  close(out.k, R.inertia(shape, { m, r }) / (m * r * r), 1e-12);
  // speed from height matches the incline result at h = L sin(theta)
  close(R.rollingSpeedFromHeight(shape, { m, r }, L * Math.sin(theta * Math.PI / 180)), out.v, 1e-9);
  // scaling: doubling the mass leaves the acceleration unchanged
  close(R.rollingIncline(shape, { m: 2 * m, r }, theta, L).a, out.a, 1e-9);
  // a steeper slope always accelerates more
  if (theta < 80) a.ok(R.rollingIncline(shape, { m, r }, theta + 5, L).a > out.a);
}
console.log('rotational dynamics tests passed (400 random cases)');
