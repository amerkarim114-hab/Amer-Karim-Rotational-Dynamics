<!-- ak-author -->
<p align="center">
  <a href="https://eng-amer-karim.vercel.app"><img src="author.png" width="88" height="88" alt="Eng. Amer Karim"></a><br>
  <a href="https://eng-amer-karim.vercel.app"><b>Eng. Amer Karim</b> — Senior 2027 · One Day or Day One</a>
</p>

---

# Amer Karim Rotational Dynamics Calculator

Rotational mechanics for secondary-school physics: moment of inertia, torque, angular momentum, rotational energy, and a body rolling down an incline.

## What it does

- **Moment of inertia** for a point mass, a rod about its centre or its end, a disc, a hoop, a solid sphere, a thin shell, a rectangular plate, or a value you already know. Shows `k = I/(m r²)`, the number that decides rolling.
- **Rotational dynamics:** torque `τ = I α`, angular momentum `L = I ω`, rotational kinetic energy `½ I ω²`, work `τ Δθ`, power `τ ω`.
- **Rolling without slipping** down an incline: acceleration `a = g sinθ / (1 + k)`, time, final speed, angular speed, the split between translational and rotational energy, the friction force needed, and the minimum coefficient of static friction. It also checks that `m g h` equals the total kinetic energy.
- Parallel-axis theorem helper.

## Files

| File | Purpose |
|---|---|
| `index.html` | the page (Arabic interface, right to left) |
| `lib.js` | the physics: inertia table, dynamics, rolling |
| `test.js` | Node tests: textbook values plus 400 random cases |

## Tests

```
node test.js
```

Checks every inertia formula, the parallel-axis theorem against the rod about its end, the rolling accelerations `5g sinθ/7` (solid sphere), `2g sinθ/3` (disc) and `g sinθ/2` (hoop), and 400 random cases for energy conservation, `v² = 2as`, `s = ½at²`, `v = ωr`, and mass independence of the acceleration.

## Live

https://amerkarim114-hab.github.io/Amer-Karim-Rotational-Dynamics/

## Author

Amer Karim. Unofficial student tool.
