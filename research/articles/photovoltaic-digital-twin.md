---
title: Modelling a photovoltaic panel with the single-diode model
description: The five-parameter circuit behind the photovoltaic digital twin, from its current-voltage equation to the quantities used to compare it with measurements.
date: 2026-12-31
---

These notes cover the model behind a digital twin of a photovoltaic panel.
The core building block is the single-diode model, which represents a solar cell or a series string of cells with a current source, a diode, and two parasitic resistances.
The aim of this note is to write down the circuit, its equations, and the quantities that can be checked against measurements.

## The single-diode circuit

Under illumination, a photovoltaic cell generates a photocurrent $I_{ph}$ proportional to the incident irradiance.
The diode $D$ represents the p-n junction, and the resistances $R_s$ and $R_{sh}$ account for losses.

![Single-diode equivalent circuit of a photovoltaic module](images/single-diode-model.svg "Figure 1. Single-diode equivalent circuit. The photocurrent source feeds the diode, the shunt resistance, and the series resistance before the output terminals.")

The photocurrent source pushes current from the bottom node to the top node.
The diode is forward biased by that current and conducts from top to bottom.
The series resistance $R_s$ collects the ohmic losses of the semiconductor, the contacts, and the connections.
The shunt resistance $R_{sh}$ represents leakage paths around the junction, so a good cell has a large $R_{sh}$ and a small $R_s$.

### Sign convention

The output current $I$ is positive when the panel delivers power to an external load.
The output voltage $V$ is measured between the positive terminal on the top rail and the negative terminal on the bottom rail.
Both quantities refer to the same operating point, so the model describes a curve $I(V)$ rather than a single value.

## Current-voltage characteristic

Applying Kirchhoff's current law to the top node gives the output current as the photocurrent minus the diode and shunt currents:

$$
I = I_{ph} - I_D - I_{sh}.
$$

The diode current follows the Shockley equation.
The voltage across the diode is the output voltage plus the drop across the series resistance, $V + I R_s$.
For a module with $N_s$ cells in series and a diode ideality factor $n$, this gives

$$
I_D = I_0 \left[\exp\left(\frac{V + I R_s}{n N_s V_T}\right) - 1\right],
$$

where $I_0$ is the dark saturation current and $V_T$ is the thermal voltage of a cell:

$$
V_T = \frac{k_B T}{q}, \qquad k_B = 1.380649 \times 10^{-23}\ \mathrm{J/K}, \qquad q = 1.602176634 \times 10^{-19}\ \mathrm{C}.
$$

At room temperature, $V_T$ is close to $26\ \mathrm{mV}$.
The shunt current is set by the same junction voltage $V + I R_s$:

$$
I_{sh} = \frac{V + I R_s}{R_{sh}}.
$$

Combining the three currents yields the implicit current-voltage characteristic of the single-diode model:

$$
I = I_{ph} - I_0 \left[\exp\left(\frac{V + I R_s}{n N_s V_T}\right) - 1\right] - \frac{V + I R_s}{R_{sh}}.
$$

For a given voltage $V$, the current $I$ appears on both sides, so the equation is solved numerically, for example with Newton's method.
The same equation is used in the other direction when the load fixes the current and the model must find the voltage.

### Open circuit and short circuit

At short circuit, $V = 0$ and the diode term is small, so the current is close to the photocurrent:

$$
I_{sc} \approx \frac{I_{ph}}{1 + R_s / R_{sh}} \approx I_{ph}.
$$

At open circuit, $I = 0$ and the shunt term can be neglected for a good cell, which gives

$$
V_{oc} \approx n N_s V_T \ln\left(\frac{I_{ph}}{I_0} + 1\right).
$$

These two limits give quick checks on a set of parameters before using the full model.

## Irradiance and temperature

The photocurrent scales with irradiance and drifts slowly with temperature.
Around the reference conditions, it is commonly written as

$$
I_{ph} = \left[I_{sc,ref} + \alpha_{I,sc} (T - T_{ref})\right] \frac{G}{G_{ref}},
$$

where $G$ is the irradiance, $T$ is the cell temperature in kelvin, and $\alpha_{I,sc}$ is the temperature coefficient of the short-circuit current.
The reference conditions are usually $G_{ref} = 1000\ \mathrm{W/m^2}$ and $T_{ref} = 298.15\ \mathrm{K}$.

The saturation current depends strongly on temperature:

$$
I_0(T) = I_{0,ref} \left(\frac{T}{T_{ref}}\right)^3 \exp\left[\frac{q E_g}{n k_B} \left(\frac{1}{T_{ref}} - \frac{1}{T}\right)\right],
$$

where $E_g$ is the bandgap energy of the absorber in electronvolts.
This strong temperature dependence is the main reason open-circuit voltage falls as the panel heats up.

## Power, fill factor, and efficiency

The power delivered at an operating point is the product of voltage and current:

$$
P = V I.
$$

The maximum power point $(V_{mp}, I_{mp})$ is the point on the $I(V)$ curve where the power is maximal, so it satisfies

$$
\frac{dP}{dV} = I + V \frac{dI}{dV} = 0, \qquad P_{max} = V_{mp} I_{mp}.
$$

Two normalized figures summarize the curve.
The fill factor compares the maximum power with the rectangle $V_{oc} I_{sc}$, and the efficiency compares it with the incident power over the panel area $A$:

$$
FF = \frac{P_{max}}{V_{oc} I_{sc}}, \qquad \eta = \frac{P_{max}}{G A}.
$$

For the digital twin, $I_{sc}$, $V_{oc}$, $P_{max}$, and $FF$ are natural outputs to compare with measurements or with datasheet values.

## Parameters of the model

Five parameters are unknown in the equations above.

| Symbol | Meaning | Unit |
| --- | --- | --- |
| $I_{ph}$ | Photocurrent | A |
| $I_0$ | Dark saturation current | A |
| $n$ | Diode ideality factor | 1 |
| $R_s$ | Series resistance | $\Omega$ |
| $R_{sh}$ | Shunt resistance | $\Omega$ |

The remaining inputs, $G$, $T$, $N_s$, and the constants $k_B$, $q$, $E_g$, are either measured or known from the panel datasheet.
The five parameters themselves are rarely listed directly.
They are fitted to measured current-voltage curves, or extracted from a small set of datasheet values measured under standard test conditions.
Once identified, they turn the circuit into a simulator that responds to changing irradiance and temperature, which is the basis of the digital twin.

## References

1. W. Shockley, "The theory of p-n junctions in semiconductors and p-n junction transistors," *Bell System Technical Journal*, vol. 28, no. 3, pp. 435-489, 1949.
2. W. De Soto, S. A. Klein, and W. A. Beckman, "Improvement and validation of a model for photovoltaic array performance," *Solar Energy*, vol. 80, no. 1, pp. 78-88, 2006.
3. D. Sera, R. Teodorescu, and P. Rodriguez, "PV panel model based on datasheet values," in *Proc. IEEE International Symposium on Industrial Electronics (ISIE)*, 2007, pp. 2392-2396.
