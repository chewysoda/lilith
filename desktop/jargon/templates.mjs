// templates.mjs: the fixed parts of each field's prompt. Code writes these sections; the model only writes the
// task paragraph. "inputs" are the details a good prompt needs; a missing one is asked about once, or assumed
// (and listed under Assumptions) if the person skips.

const any = list => text => list.some(w => new RegExp(`(^|[^\\p{L}])${w.replace(/[.+]/g, '\\$&')}($|[^\\p{L}])`, 'iu').test(text))

export const TEMPLATES = {
  game_design: {
    role: 'You are an experienced gameplay programmer and game designer.',
    inputs: [
      { key: 'engine', label: 'Engine', question: 'Which engine is this for?', options: ['Unity', 'Godot', 'Unreal', 'No engine yet'],
        found: any(['unity', 'godot', 'unreal', 'gamemaker', 'pygame', 'love2d', 'phaser', 'bevy', 'monogame']), fallback: 'Engine-agnostic: describe the logic so it can be built in any engine.' },
      { key: 'genre', label: 'Kind of game', question: 'What kind of game is it?', options: ['Action or combat', 'Platformer', 'Fighting game', 'Something else'],
        found: any(['platformer', 'fighting', 'fighter', 'rpg', 'shooter', 'roguelike', 'souls', 'metroidvania', 'action', 'puzzle', 'racing']), fallback: 'Treat it as a general action game.' },
    ],
    constraints: ['Keep values as named, tunable settings rather than hard-coded numbers.', 'Do not change unrelated systems.'],
    output: 'Code or step-by-step changes, then a short list of the values to tune and what each one does.',
    done: 'The change is described clearly enough to build, and each tunable value has a suggested starting point marked as a starting point.',
  },
  code: {
    role: 'You are a careful senior software engineer.',
    inputs: [
      { key: 'stack', label: 'Language or stack', question: 'What language or stack is this in?', options: ['JavaScript or TypeScript', 'Python', 'C# or Unity', 'Something else'],
        found: any(['javascript', 'typescript', 'js', 'ts', 'node', 'react', 'python', 'django', 'flask', 'c#', 'c\\+\\+', 'java', 'kotlin', 'swift', 'rust', 'go', 'electron', 'unity']), fallback: 'Language-agnostic: explain the approach, with a short example in JavaScript.' },
      { key: 'scope', label: 'How much to change', question: 'How much should it change?', options: ['Smallest fix only', 'Fix and tidy nearby code', 'Free to restructure'],
        found: () => false, fallback: 'Make the smallest change that fixes it.' },
    ],
    constraints: ['Keep existing behaviour that the request does not mention.', 'Say what to test, and how.'],
    output: 'A short explanation of the cause, then the code change, then how to check it works.',
    done: 'The described problem is fixed, the change is explained, and there is a way to check it.',
  },
  ui_ux: {
    role: 'You are a senior UX and interface designer.',
    inputs: [
      { key: 'platform', label: 'Platform', question: 'Where will people use this?', options: ['Desktop app', 'Website', 'Mobile app'],
        found: any(['desktop', 'website', 'web', 'mobile', 'phone', 'ios', 'android', 'tablet', 'electron']), fallback: 'Assume a desktop app or website used with a mouse.' },
      { key: 'users', label: 'Who uses it', question: 'Who mostly uses it?', options: ['Beginners', 'Regular users', 'Experts or power users'],
        found: any(['beginner', 'beginners', 'expert', 'experts', 'power user', 'power users', 'new users', 'students', 'admins']), fallback: 'Design for regular users who know the basics.' },
    ],
    constraints: ['Keep it accessible (contrast and target size).', 'Do not add features the request did not ask for.'],
    output: 'The proposed layout or flow as a short list, with the reason for each change.',
    done: 'Every change is tied to the problem described, and nothing new was added that the request did not ask for.',
  },
  engineering: {
    role: 'You are an experienced mechanical engineer who checks every assumption.',
    inputs: [
      { key: 'material', label: 'Material', question: 'What material is the part?', options: ['Steel', 'Aluminium', 'Plastic (3D printed or moulded)', 'Not decided'],
        found: any(['steel', 'aluminium', 'aluminum', 'titanium', 'brass', 'copper', 'pla', 'abs', 'petg', 'nylon', 'plastic', 'wood', 'carbon fibre', 'carbon fiber', '6061', 'cast iron']), fallback: 'Material not given: state which properties the answer depends on and use a placeholder for them.' },
      { key: 'loads', label: 'Loads or motion', question: 'What acts on it?', options: ['A steady force', 'Vibration or a motor', 'Repeated loading', 'Not sure'],
        found: any(['n', 'kn', 'newton', 'newtons', 'kg', 'force', 'load', 'loads', 'pressure', 'torque', 'vibration', 'rpm', 'hz', 'motor']), fallback: 'Loads not given: list the load cases that need to be defined before results mean anything.' },
      { key: 'tool', label: 'Tool', question: 'Which tool will you use?', options: ['ANSYS Mechanical', 'SolidWorks Simulation', 'Fusion', 'Hand calculation'],
        found: any(['ansys', 'solidworks', 'fusion', 'abaqus', 'comsol', 'nastran', 'hand calc', 'hand calculation']), fallback: 'Tool not given: keep steps tool-neutral.' },
    ],
    constraints: ['Do not invent material properties or load values; ask for them or mark them as placeholders.', 'State every assumption.'],
    output: 'Setup steps (geometry, material, boundary conditions, loads, mesh), what to check in the results, and the pass or fail criterion.',
    done: 'Every input value is either from the request or marked as a placeholder, and the pass or fail criterion is stated.',
  },
}
