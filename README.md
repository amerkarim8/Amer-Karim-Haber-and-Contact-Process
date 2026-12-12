# Amer Karim · The Haber Process and Kp

`N₂ + 3H₂ ⇌ 2NH₃` as a working page: Kp from an equilibrium mixture, the mixture that reaches a given Kp, how temperature moves K, and why the industrial conditions are what they are. In Arabic.

**Live:** https://amerkarim8.github.io/Amer-Karim-Haber-and-Contact-Process/

## What it does

1. **Kp from a mixture.** The moles of each gas at equilibrium and the total pressure give the partial pressures and `Kp = p(NH₃)² / (p(N₂)·p(H₂)³)`.
2. **The mixture from Kp.** Starting from a moles of nitrogen and b of hydrogen, the extent of reaction x is found by halving the interval until the Kp it produces matches the one you gave. The equilibrium moles of all three gases come out with it.
3. **Temperature and K.** van't Hoff's equation, with the enthalpy in kJ per mole and the assumption that it stays constant over the range. An exothermic reaction loses K as it is heated and an endothermic one gains it, which is the whole point of the 450 °C compromise.
4. **The Contact process.** `2SO₂ + O₂ ⇌ 2SO₃` with its own Kp, its own extent of reaction, and the three conditions a sulphuric acid plant uses. The same page, because the chemistry is the same question asked twice.
5. **The industrial conditions.** Pressure, temperature, catalyst and the removal of ammonia for Haber, then the Contact process conditions, each with the reason it is there.

The same maths answers the pressure question directly: at a fixed Kp, going from 10 bar to 300 bar takes the extent of reaction from about 0.12 to about 0.68, which is why the plant runs at high pressure.

## The library

`lib.js` is a UMD module: the page loads it with a `<script>` tag and the tests import the same file.

```js
Haber.kpFromMixture({ nN2: 0.5, nH2: 1.5, nNH3: 1, totalPressureBar: 100 })  // Kp 5.3333e-4
Haber.extentFromKp({ nN2_0: 1, nH2_0: 3, kp: 5.3333e-4, totalPressureBar: 100 })  // x = 0.5
Haber.kAtOtherTemperature({ k1: 1, t1C: 25, t2C: 450, deltaHKj: -92 })       // 3.3651e-10
Haber.contactKp({ nSO2: 0.4, nO2: 0.7, nSO3: 0.6, totalPressureBar: 2 })     // Kp 2.73214
Haber.contactExtentFromKp({ nSO2_0: 1, nO2_0: 1, kp: 2.73214, totalPressureBar: 2 })  // x = 0.3
```

Every refusal throws with an Arabic message the page shows as it is: zero moles of nitrogen or hydrogen, negative ammonia, a pressure of zero, a Kp of zero, an extent larger than the mixture allows, and a temperature at or below absolute zero.

## Tests

```bash
npm test
```

Thirteen tests with the built-in `node:test` runner: Kp from a known mixture, that Kp giving the same mixture back when solved for the extent, the extent and the mixture describing the same state, a higher pressure pushing the mixture towards ammonia, an exothermic reaction losing K on heating while an endothermic one gains it, the same temperature leaving K alone, the Celsius to kelvin conversion, the four industrial conditions, the Contact process Kp going out to a mixture and coming back to the same extent, its three conditions, six refusals with their Arabic messages, the library in a bare `vm` context, and the page loading that same library without a second copy of the gas constant.

CI runs the suite on Node 18, 20 and 22 on every push.

## Notes

The pressure is in bar and Kp therefore carries bar⁻². The solver never guesses: it brackets the extent between zero and the smallest amount the starting mixture allows, then halves until the two ends agree to within a part in a trillion.

MIT © Amer Karim
