# Engineering terms

135 terms: 15 core entries that the translator already uses, plus 120 more collected from the glossaries listed at the end.

> **Every entry here is unchecked.** Plain meanings are short paraphrases of the source, not quotes. Open the source link before relying on one.

The core entries have the full format: plain meaning, when to use it and when not, what it gets confused with, and the messy phrases people type. The extra terms have the term, a plain meaning, any close twin that appears in the same list, and the source. Use-when notes and messy phrases for those are still to be written.

## Core entries (in the translator)

### Harmonic response analysis
- **Plain meaning:** Checking how much a part shakes, and how stressed it gets, under a steady vibrating load over a range of frequencies.
- **Use when:** You know the vibrating load, like a motor at a given speed, and want amplitude or stress.
- **Not when:** You only need where the natural frequencies are (that is modal analysis).
- **Often confused with Modal analysis:** Harmonic response needs a load and gives amplitudes; modal analysis needs no load and gives natural frequencies.
- **Messy phrases:** harmonic analysis, frequency response, forced vibration analysis, response to a vibrating load, sinusoidal load response, harmonic response
- **Source:** [Harmonic Response Analysis (Ansys Mechanical User's Guide)](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/wb_sim/ds_harmonic_analysis_type.html)

### Modal analysis
- **Plain meaning:** Finding the frequencies a part naturally vibrates at, and the shapes it vibrates in.
- **Use when:** You need to know where the part's natural frequencies are, for example to keep them away from a motor's speed.
- **Not when:** You want the actual response amplitude to a given vibrating load (that is harmonic response).
- **Often confused with Harmonic response analysis:** Modal analysis finds natural frequencies with no load; harmonic response gives the response to a specific oscillating load.
- **Messy phrases:** modal, mode shapes, natural modes, find natural frequencies, how it vibrates on its own, free vibration analysis
- **Source:** [Modal analysis using FEM (Wikipedia)](https://en.wikipedia.org/wiki/Modal_analysis_using_FEM)

### Static structural analysis
- **Plain meaning:** Checking stress and bending under loads that are applied slowly or stay constant, ignoring vibration.
- **Use when:** Loads are steady or change slowly, and you want stress and deflection.
- **Not when:** Loads change quickly or the part vibrates (use modal or harmonic response analysis).
- **Often confused with Modal analysis:** Static analysis handles steady loads; modal analysis finds how the part naturally vibrates.
- **Messy phrases:** static analysis, static structural, linear static, steady load analysis, will it hold under the load, stress under a constant load
- **Source:** [Structural dynamics (Wikipedia)](https://en.wikipedia.org/wiki/Structural_dynamics)

### Factor of safety
- **Plain meaning:** How many times stronger the part is than it needs to be for the biggest expected load.
- **Use when:** You want to report or check the margin against failure.
- **Not when:** You only want the raw stress value (von Mises) without comparing to a limit.
- **Messy phrases:** fos, safety factor, sf, how much margin, how much stronger than needed, design margin
- **Source:** [Factor of safety (Wikipedia)](https://en.wikipedia.org/wiki/Factor_of_safety)

### Fatigue
- **Plain meaning:** A part cracks after being loaded and unloaded many times, even if each load is small.
- **Use when:** The load repeats: vibration, rotation, or many uses.
- **Not when:** It is one big load applied once (check yield strength).
- **Often confused with Yield strength:** Fatigue comes from many repeated loads; yielding is from one load above the yield strength.
- **Messy phrases:** metal fatigue, cyclic loading failure, breaks after many cycles, cracks over time from vibration, repeated loading, fatigue life
- **Source:** [Fatigue (material) (Wikipedia)](https://en.wikipedia.org/wiki/Fatigue_of_materials)

### Yield strength
- **Plain meaning:** The stress at which a material stops springing back and starts to bend permanently.
- **Use when:** You need the material limit for a one-time load.
- **Not when:** The load repeats many times (that is fatigue, which can fail below yield).
- **Often confused with Fatigue:** Yield is failure from one large load; fatigue is cracking from many repeated smaller loads.
- **Messy phrases:** yield stress, yield point, elastic limit, permanent bend, starts to deform permanently, plastic deformation starts
- **Source:** [Yield (engineering) (Wikipedia)](https://en.wikipedia.org/wiki/Yield_(engineering))

### Boundary conditions
- **Plain meaning:** How the part is held in place in the simulation: where it is fixed or supported.
- **Use when:** You are setting up where and how the part is held.
- **Not when:** You mean the forces, motion or heat applied (those are loads).
- **Often confused with Loads:** Boundary conditions hold the part; loads push, pull, move or heat it.
- **Messy phrases:** bcs, constraints, supports, fixed support, how the part is held, where it is bolted down
- **Source:** [Overview of loads and constraints in Nastran (Autodesk)](https://www.autodesk.com/learn/ondemand/module/apply-different-types-of-loads-and-constraints-in-FEA/unit/7g3N33rvpjByQ4bDeESg3)

### Loads
- **Plain meaning:** The forces, motion or temperature applied to the part in the simulation.
- **Use when:** You are describing what acts on the part.
- **Not when:** You mean how the part is fixed or supported (that is boundary conditions).
- **Often confused with Boundary conditions:** Loads act on the part; boundary conditions hold it.
- **Messy phrases:** load, applied force, forces on the part, pressure load, what pushes on it, load case
- **Source:** [Overview of loads and constraints in Nastran (Autodesk)](https://www.autodesk.com/learn/ondemand/module/apply-different-types-of-loads-and-constraints-in-FEA/unit/7g3N33rvpjByQ4bDeESg3)

### Mesh convergence
- **Plain meaning:** Make the mesh finer until the results stop changing much, so you can trust them.
- **Use when:** You need to trust a stress number, or it keeps changing when the mesh changes.
- **Not when:** You mean how the part is held and loaded (that is boundary conditions).
- **Messy phrases:** mesh independence, mesh refinement study, convergence study, results change with mesh, refine the mesh until it stops changing, mesh sensitivity
- **Source:** [Mesh convergence (Autodesk Fusion help)](https://help.autodesk.com/cloudhelp/ENU/Fusion-Simulate/files/SIM-MESH-CONVERGENCE.htm)

### Buckling
- **Plain meaning:** A thin part under compression suddenly bows or crumples, often well below the stress that would break it.
- **Use when:** Slender columns, thin walls or panels are under compression.
- **Not when:** You mean ordinary bending under load (that is deflection).
- **Often confused with Deflection:** Buckling is a sudden loss of stability; deflection is the normal amount of bending.
- **Messy phrases:** buckle, column collapse, bows under compression, sudden collapse under compression, thin wall crumples, euler buckling
- **Source:** [Buckling (Wikipedia)](https://en.wikipedia.org/wiki/Buckling)

### Deflection
- **Plain meaning:** How far a beam or part bends sideways under load.
- **Use when:** You care how much a part bends or sags, even if it does not break.
- **Not when:** The part suddenly gives way under compression (that is buckling).
- **Often confused with Buckling:** Deflection is gradual bending under load; buckling is a sudden change of shape under compression.
- **Messy phrases:** displacement, sag, bending distance, how much it bends, how far it moves under load, beam sag
- **Source:** [Deflection (engineering) (Wikipedia)](https://en.wikipedia.org/wiki/Deflection_(engineering))

### Stress concentration
- **Plain meaning:** A spot, like a sharp corner or a hole, where stress is much higher than around it.
- **Use when:** Peak stress sits at a corner, hole, notch or fillet.
- **Not when:** You mean an artificial peak from a bad mesh or a point load (check mesh convergence first).
- **Often confused with Mesh convergence:** A stress concentration is a real peak from geometry; a peak that keeps rising as you refine the mesh needs a convergence check.
- **Messy phrases:** stress raiser, stress riser, hot spot, sharp corner stress, stress at the hole, kt factor
- **Source:** [Stress concentration (Wikipedia)](https://en.wikipedia.org/wiki/Stress_concentration_factor)

### Von Mises stress
- **Plain meaning:** One number that combines all the stresses at a point, compared with yield strength to see if a ductile metal will start to yield.
- **Use when:** You want to know if a ductile metal part (steel, aluminium) will start to deform permanently.
- **Not when:** The material is brittle, or the failure is from repeated loading (fatigue) or collapse under compression (buckling).
- **Often confused with Yield strength:** Von Mises stress is what the part sees; yield strength is the material's limit you compare it to.
- **Messy phrases:** von mises, equivalent stress, vm stress, will it yield, combined stress value, mises stress
- **Source:** [von Mises yield criterion (Wikipedia)](https://en.wikipedia.org/wiki/Von_Mises_yield_criterion)

### Natural frequency
- **Plain meaning:** The rate at which something vibrates on its own when disturbed.
- **Use when:** You are talking about a property of the part itself.
- **Not when:** You mean the large build-up when a load matches that frequency (that is resonance).
- **Often confused with Resonance:** Natural frequency is a property of the part; resonance is what happens when a load drives it at that frequency.
- **Messy phrases:** resonant frequency, eigenfrequency, fundamental frequency, the frequency it likes to vibrate at, frequency it rings at, first mode frequency
- **Source:** [Natural frequency (Wikipedia)](https://en.wikipedia.org/wiki/Natural_frequency)

### Resonance
- **Plain meaning:** When a vibrating load matches a part's natural frequency, the shaking grows much larger.
- **Use when:** Something shakes badly at one particular speed or frequency.
- **Not when:** You only need the frequencies themselves (that is natural frequency or modal analysis).
- **Often confused with Natural frequency:** Resonance is the amplified response; natural frequency is the frequency where it can happen.
- **Messy phrases:** resonating, vibrations get huge, shakes violently at one speed, amplitude builds up, forced at natural frequency, buzzes at certain rpm
- **Source:** [Natural frequency (Wikipedia)](https://en.wikipedia.org/wiki/Natural_frequency)

## More terms, by subtopic

### Mechanics of materials and structures

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Stress–strain curve | A chart of stress against strain for a material, from a load test. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Elasticity | A body returning to its shape when the load is removed. | Deformation | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Deformation | A change in shape or size, elastic (reversible) or plastic (permanent). | Elasticity | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Yield point | Where elastic behaviour ends and permanent deformation starts. | Tensile strength | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Tensile strength | The highest stress a material takes while being pulled before breaking. | Yield point; Compressive strength | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Compressive strength | How much load that tries to shorten or crush a material it can take. | Tensile strength | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Modulus of elasticity | A material's stiffness: the slope of the elastic part of its stress-strain curve. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Bulk modulus | How strongly a substance resists being compressed. | Modulus of elasticity | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Brittleness | Breaking with little permanent deformation or absorbed energy. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Bending | How a slender part behaves when loaded across its length. | Buckling | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Bending moment | The internal reaction in a part when a load makes it bend. |  | [Glossary of structural engineering](https://en.wikipedia.org/wiki/Glossary_of_structural_engineering) |
| Beam | A structural part that carries loads across its length, mainly by bending. |  | [Glossary of structural engineering](https://en.wikipedia.org/wiki/Glossary_of_structural_engineering) |
| Cantilever | A beam or plate fixed at one end and sticking out from its support. |  | [Glossary of structural engineering](https://en.wikipedia.org/wiki/Glossary_of_structural_engineering) |
| Area moment of inertia | A shape property for how its area is spread about an axis, used in bending. | Mass moment of inertia | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Mohr's circle | A graphical method for working out stresses in a loaded part. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Macaulay's method | A way to find beam deflection, useful with several separate loads. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Castigliano's method | Finding displacements in elastic structures from strain energy. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Material failure theory | The study of when solid materials fail under load. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Delamination | A material splitting into layers. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Structural loads | Forces, deformations or accelerations applied to a structure. |  | [Glossary of structural engineering](https://en.wikipedia.org/wiki/Glossary_of_structural_engineering) |
| Bearing capacity | How much load soil can carry without shear failure. |  | [Glossary of structural engineering](https://en.wikipedia.org/wiki/Glossary_of_structural_engineering) |

### Materials and processes

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Composite material | A material made of two or more parts whose combined properties differ from each. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Carbon fiber reinforced polymer | A strong, light plastic reinforced with carbon fibres. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Alloy | A mix of metals, or of a metal and another element. |  | [Glossary of structural engineering](https://en.wikipedia.org/wiki/Glossary_of_structural_engineering) |
| Annealing | Heat treatment that relieves internal stress and makes metal softer and more ductile. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Austenitization | Heating steel until its crystal structure turns from ferrite to austenite. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Corrosion | Gradual destruction of metal by chemical or electrochemical reaction. | Wear | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Wear | Gradual removal or deformation of a surface. | Corrosion; Abrasion | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Abrasion | Scuffing or wearing down a surface. | Wear | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Cast iron | Iron-carbon alloys with over 2% carbon and a low melting point. |  | [Glossary of structural engineering](https://en.wikipedia.org/wiki/Glossary_of_structural_engineering) |
| Casting | Shaping an object by pouring molten material into a mould. | Molding | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Molding | Shaping liquid or soft material inside a rigid mould. | Casting | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Cold forming | Bending or rolling metal below its recrystallisation temperature. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Allowance | A planned difference from a nominal size, like extra metal left for machining. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Design for manufacturability | Designing products so they're easy to make. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Accelerated life testing | Testing under harsher-than-normal stress to predict service life. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |

### Machine elements and mechanisms

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Machine element | A basic mechanical part like a bearing, axle, fastener, seal or gear train. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Mechanism | A device that turns input force and motion into a different output. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Mechanical advantage | The ratio of output force to input force. | Gear ratio | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Gear | A toothed wheel that meshes with another to pass on torque and speed. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Gear ratio | The ratio of mating gears' sizes, setting speed ratio and mechanical advantage. | Mechanical advantage | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Backlash | Play or lost motion from gaps between parts. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Backdrive | Running a component in reverse, from its output to its input. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Bearing | A part that limits motion to the wanted direction and reduces friction. | Bushing | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Bushing | A vibration isolator between two parts that damps energy. | Bearing | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Ball screw | Turns rotation into straight-line motion using balls in a helical track. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Ball spline | A linear bearing that slides freely while passing on torque. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Ball detent | A mechanism that holds a moving part in a set position for a while. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Belt | A flexible loop linking shafts to pass on power. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Belt friction | Friction between a belt and a surface, which makes tension differ at each end. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Clutch | A device that connects and disconnects power between two shafts. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Crankshaft | A shaft that converts back-and-forth motion into rotation. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Constant-velocity joint | A joint that passes power through a changing angle at steady speed. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Differential | A gear train where one shaft turns at the average of the other two. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Driveshaft | A shaft that carries torque between drivetrain parts. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Axle | A central shaft for a wheel or gear. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Coil spring | A helical spring that stores energy and absorbs shock. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Cotter pin | A pin through a hole that holds parts together. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Clevis fastener | A U-shaped bracket held with a pin. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Lever | A rigid beam on a pivot that multiplies force. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Wedge | A movable inclined plane for splitting, lifting or holding. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Valve | A device that controls fluid flow by opening, closing or partly blocking it. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Ackermann steering geometry | Steering linkage that lets the inner and outer wheels turn on different circles. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |

### Dynamics and motion

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Acceleration | The rate of change of velocity. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Angular velocity | How fast something rotates, in radians per second. | Angular acceleration | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Angular acceleration | How fast angular velocity changes. | Angular velocity | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Angular momentum | Rotational momentum, kept unless an outside torque acts. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Mass moment of inertia | A body's resistance to speeding up or slowing down its rotation. | Area moment of inertia | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Centripetal force | The inward force that keeps something moving in a circle. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Center of mass | The weighted centre of an object. | Center of gravity | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Center of gravity | An object's balance point. | Center of mass | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Friction | The force resisting sliding between surfaces or fluid layers. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Damping ratio | How quickly energy loss calms an oscillation. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Multibody system | Studying how linked rigid or flexible bodies move. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Dynamometer | A device that measures torque and speed to work out power. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |

### Thermodynamics, heat and fluids

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Thermodynamics | The physics of heat, work, temperature and energy. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Adiabatic process | A process with no heat entering or leaving. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Carnot cycle | An ideal cycle that sets the highest possible efficiency between two temperatures. | Brayton cycle | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Brayton cycle | An ideal heat-engine cycle that gas turbines approximate. | Carnot cycle | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Coefficient of performance | Useful heating or cooling divided by the work a heat pump or fridge needs. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Coefficient of thermal expansion | How much size changes per degree of temperature change. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Biot number | Compares heat conduction inside a body with convection at its surface. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Heat engine | A system that turns heat or chemical energy into mechanical work. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Compression ratio | An engine chamber's largest volume divided by its smallest. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Absolute pressure | Pressure measured from a perfect vacuum. | Gauge pressure | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Bernoulli's principle | In a flow, faster speed comes with lower pressure or potential energy. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Buoyancy | The upward force from displacing a fluid. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Pascal's law | A pressure change in a confined fluid spreads equally through it. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Newtonian fluid | A fluid whose viscous stress is proportional to its strain rate. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Navier–Stokes equations | Equations describing how viscous fluids move. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Mach number | An object's speed divided by the speed of sound. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Nozzle | A shaped duct that speeds up a flow at the cost of pressure. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Capillary action | Liquid flowing through narrow spaces without outside force. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Phase diagram | A chart of which phases exist at which pressures and temperatures. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Computational fluid dynamics | Simulating fluid flow numerically on a computer. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |

### Electrical and control

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Actuator | A device that turns a control signal and energy into motion. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Control theory | Mathematics for controlling dynamic systems stably with little overshoot. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Automation | Running a process with minimal human help using control systems. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Electric motor | A machine that turns electrical energy into rotation. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Ohm's law | Current equals voltage divided by resistance. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Capacitor | A component that stores energy in an electric field. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Capacitance | The ability to store electric charge. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Alternating current | Current that reverses direction periodically. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Amplifier | A device that boosts a signal's power. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Norton's theorem | Replacing a linear circuit with a current source in parallel with a resistor. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Mutual inductance | How much a current change in one coil induces voltage in another. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Accelerometer | A device that measures acceleration. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Mobile robot | A robot that moves through its environment. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |

### Design, drawing and analysis

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Engineering drawing | A technical drawing with the sizes and tolerances needed to make a part. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| CAD | Using computers to create, change and analyse designs. | CAM; Computer-aided engineering | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| CAM | Using software to control machine tools. | CAD | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Computer-aided engineering | Software for engineering analysis like FEA, CFD and multibody dynamics. | CAD | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| CNC | Machine tools run automatically by a computer program. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Accuracy and precision | Accuracy is closeness to the true value; precision is closeness of repeated results. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Multidisciplinary design optimization | Optimising a design across several disciplines at once. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Mathematical optimization | Picking the best option by maximising or minimising an objective. |  | [Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z) |
| Benefit–cost analysis | Comparing alternatives' benefits and costs to pick the best. |  | [Glossary of structural engineering](https://en.wikipedia.org/wiki/Glossary_of_structural_engineering) |
| Dimensionless number | A quantity with no physical units. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |
| Conservation of energy | An isolated system's total energy stays the same. |  | [Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L) |
| Conservation of mass | Mass in a closed system is neither created nor destroyed. |  | [Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering) |

## Sources

- [Wikipedia: Glossary of mechanical engineering](https://en.wikipedia.org/wiki/Glossary_of_mechanical_engineering)
- [Wikipedia: Glossary of structural engineering](https://en.wikipedia.org/wiki/Glossary_of_structural_engineering)
- [Wikipedia: Glossary of engineering A–L](https://en.wikipedia.org/wiki/Glossary_of_engineering:_A%E2%80%93L)
- [Wikipedia: Glossary of engineering M–Z](https://en.wikipedia.org/wiki/Glossary_of_engineering:_M%E2%80%93Z)
- Core entries: the source named on each entry

The engineering glossaries were long, so only the parts that loaded were read; terms past those points are missing. Pure chemistry, biology, units and organisation names were left out.
