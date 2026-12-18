// Standard, non-custom Hevy exercise names and muscle groups checked via
// the Hevy exercise search, 2026-12-18. Only exact names are eligible.
// Each row lists the primary muscle first, then secondary muscles.
const groups = [
  ['back biceps forearms lats', [
    "Bent Over Row (Band)",
    "Bent Over Row (Barbell)",
    "Bent Over Row (Dumbbell)",
    "Bent Over Row (Smith Machine)",
    "Chest Supported T Bar Row",
    "Inverted Row",
    "Landmine Row",
    "Seated Cable Row - Bar Grip",
    "Seated Cable Row - Bar Wide Grip",
    "Seated Cable Row - V Grip (Cable)",
    "Seated Row (Machine)",
    "T Bar Row",
  ]],
  ['back glutes hamstrings lats', [
    "Rack Pull",
  ]],
  ['back glutes hamstrings', [
    "Back Extension (Hyperextension)",
    "Back Extension (Weighted Hyperextension)",
  ]],
  ['back', [
    "Back Extension (Machine)",
    "Shrug (Barbell)",
    "Shrug (Cable)",
    "Shrug (Dumbbell)",
    "Shrug (Machine)",
  ]],
  ['biceps forearms', [
    "Cross Body Hammer Curl",
    "Hammer Curl (Band)",
    "Hammer Curl (Cable)",
    "Hammer Curl (Dumbbell)",
    "Pinwheel Curl (Dumbbell)",
    "Plate Curl",
    "Reverse Curl (Barbell)",
    "Reverse Curl (Cable)",
    "Seated Incline Hammer Curl (Dumbbell)",
  ]],
  ['biceps', [
    "21s Bicep Curl",
    "Bicep Curl (Barbell)",
    "Bicep Curl (Cable)",
    "Bicep Curl (Dumbbell)",
    "Bicep Curl (Machine)",
    "Concentration Curl",
    "Drag Curl",
    "Kettlebell Curl",
    "Preacher Curl (Barbell)",
    "Preacher Curl (Dumbbell)",
    "Preacher Curl (Machine)",
  ]],
  ['calves', [
    "Calf Extension (Machine)",
    "Seated Calf Raise",
    "Standing Calf Raise",
    "Standing Calf Raise (Barbell)",
    "Standing Calf Raise (Dumbbell)",
    "Standing Calf Raise (Machine)",
  ]],
  ['chest core shoulders triceps', [
    "Plank Pushup",
  ]],
  ['chest shoulders triceps', [
    "Bench Press (Barbell)",
    "Bench Press (Cable)",
    "Bench Press (Dumbbell)",
    "Bench Press (Smith Machine)",
    "Chest Dip",
    "Chest Dip (Assisted)",
    "Chest Press (Band)",
    "Chest Press (Machine)",
    "Clap Push Ups",
    "Decline Bench Press (Barbell)",
    "Decline Bench Press (Dumbbell)",
    "Decline Push Up",
    "Incline Bench Press (Barbell)",
    "Incline Bench Press (Dumbbell)",
    "Incline Bench Press (Smith Machine)",
    "Incline Chest Press (Machine)",
    "Iso-Lateral Chest Press (Machine)",
    "Plate Press",
    "Push Up",
    "Ring Dips",
  ]],
  ['chest', [
    "Butterfly (Pec Deck)",
    "Cable Fly Crossovers",
    "Chest Fly (Band)",
    "Chest Fly (Dumbbell)",
    "Chest Fly (Machine)",
    "Chest Fly (Suspension)",
    "Decline Chest Fly (Dumbbell)",
    "Low Cable Fly Crossovers",
    "Seated Chest Flys (Cable)",
  ]],
  ['core back biceps chest forearms shoulders', [
    "Landmine 180",
  ]],
  ['core forearms', [
    "Hanging Leg Raise",
  ]],
  ['core triceps', [
    "Reverse Plank",
  ]],
  ['core', [
    "Ab Wheel",
    "Bicycle Crunch",
    "Bicycle Crunch Raised Legs",
    "Cable Crunch",
    "Crunch",
    "Crunch (Machine)",
    "Crunch (Weighted)",
    "Dragonfly",
    "Heel Taps",
    "Leg Raise Parallel Bars",
    "Lying Leg Raise",
    "Plank",
    "Side Plank",
  ]],
  ['glutes back hamstrings lats quads', [
    "Deadlift (Band)",
    "Deadlift (Barbell)",
    "Deadlift (Dumbbell)",
    "Sumo Deadlift",
  ]],
  ['glutes back hamstrings', [
    "Cable Pull Through",
    "Reverse Hyperextension",
  ]],
  ['glutes hamstrings quads', [
    "Hip Thrust",
    "Hip Thrust (Barbell)",
    "Hip Thrust (Dumbbell)",
    "Hip Thrust (Machine)",
    "Hip Thrust (Smith Machine)",
  ]],
  ['glutes', [
    "Clamshell",
    "Hip Abduction (Cable)",
    "Hip Abduction (Machine)",
    "Lateral Leg Raises",
  ]],
  ['hamstrings back glutes lats', [
    "Romanian Deadlift (Barbell)",
    "Romanian Deadlift (Dumbbell)",
    "Romanian Deadlift (Smith Machine)",
    "Single Leg Romanian Deadlift (Barbell)",
  ]],
  ['hamstrings back glutes', [
    "Single Leg Romanian Deadlift (Dumbbell)",
  ]],
  ['hamstrings calves', [
    "Lying Leg Curl (Machine)",
    "Seated Leg Curl (Machine)",
    "Standing Leg Curls",
  ]],
  ['lats back biceps forearms', [
    "Chin Up",
    "Chin Up (Assisted)",
    "Chin Up (Weighted)",
    "Dumbbell Row",
    "Kipping Pull Up",
    "Kneeling Pulldown (band)",
    "Lat Pulldown (Band)",
    "Lat Pulldown (Cable)",
    "Lat Pulldown (Machine)",
    "Negative Pull Up",
    "Pull Up",
    "Pull Up (Assisted)",
    "Pull Up (Band)",
    "Single Arm Lat Pulldown",
    "Vertical Traction (Machine)",
  ]],
  ['lats back biceps', [
    "Reverse Grip Lat Pulldown (Cable)",
  ]],
  ['lats back chest triceps', [
    "Pullover (Dumbbell)",
    "Pullover (Machine)",
  ]],
  ['lats triceps', [
    "Rope Straight Arm Pulldown",
  ]],
  ['quads calves glutes hamstrings', [
    "Jump Squat",
    "Jumping Lunge",
  ]],
  ['quads glutes hamstrings', [
    "Belt Squat (Machine)",
    "Bulgarian Split Squat (Barbell)",
    "Bulgarian Split Squat (Dumbbell)",
    "Front Squat",
    "Full Squat",
    "Goblet Squat",
    "Hack Squat",
    "Hack Squat (Machine)",
    "Lateral Lunge",
    "Leg Press (Machine)",
    "Leg Press Horizontal (Machine)",
    "Lunge",
    "Lunge (Barbell)",
    "Lunge (Dumbbell)",
    "Pendulum Squat (Machine)",
    "Single Leg Press (Machine)",
    "Split Squat (Dumbbell)",
    "Squat (Machine)",
    "Squat (Smith Machine)",
  ]],
  ['quads', [
    "Leg Extension (Machine)",
    "Single Leg Extensions",
  ]],
  ['shoulders back biceps forearms', [
    "Upright Row (Barbell)",
  ]],
  ['shoulders back', [
    "Band Pullaparts",
    "Chest Supported Reverse Fly (Dumbbell)",
    "Rear Delt Reverse Fly (Cable)",
    "Rear Delt Reverse Fly (Dumbbell)",
    "Rear Delt Reverse Fly (Machine)",
    "Reverse Fly Single Arm (Cable)",
  ]],
  ['shoulders biceps', [
    "Face Pull",
  ]],
  ['shoulders chest triceps', [
    "Pike Pushup",
  ]],
  ['shoulders core triceps', [
    "Overhead Press (Barbell)",
  ]],
  ['shoulders quads triceps', [
    "Push Press",
  ]],
  ['shoulders triceps', [
    "Arnold Press (Dumbbell)",
    "Kettlebell Shoulder Press",
    "Overhead Press (Dumbbell)",
    "Overhead Press (Smith Machine)",
    "Seated Overhead Press (Barbell)",
    "Seated Overhead Press (Dumbbell)",
    "Seated Shoulder Press (Machine)",
    "Shoulder Press (Dumbbell)",
    "Shoulder Press (Machine Plates)",
  ]],
  ['shoulders', [
    "Front Raise (Band)",
    "Front Raise (Barbell)",
    "Front Raise (Cable)",
    "Front Raise (Dumbbell)",
    "Lateral Raise (Band)",
    "Lateral Raise (Cable)",
    "Lateral Raise (Dumbbell)",
    "Lateral Raise (Machine)",
  ]],
  ['triceps chest shoulders', [
    "Bench Dip",
    "Triceps Dip",
  ]],
  ['triceps', [
    "Overhead Triceps Extension (Cable)",
    "Reverse Grip Triceps Pushdown",
    "Single Arm Tricep Extension (Dumbbell)",
    "Single Arm Triceps Pushdown (Cable)",
    "Skullcrusher (Barbell)",
    "Skullcrusher (Dumbbell)",
    "Triceps Extension (Barbell)",
    "Triceps Extension (Cable)",
    "Triceps Extension (Dumbbell)",
    "Triceps Extension (Machine)",
    "Triceps Extension (Suspension)",
    "Triceps Pressdown",
    "Triceps Pushdown",
    "Triceps Rope Pushdown",
  ]],
]
const byName = new Map()
for (const [key, names] of groups) {
  const [primary, ...secondary] = key.split(' ')
  const shares = { [primary]: 1 }
  for (const muscle of secondary) shares[muscle] = 0.5
  for (const name of names) byName.set(name, shares)
}

export function personalReplay(rows) {
  let matched = false
  const mapped = rows.map((row) => {
    if (!row.exercises) return row
    const exercises = row.exercises.map((exercise) => {
      if (exercise.muscles) return exercise
      const muscles = byName.get(exercise.lift)
      if (muscles) matched = true
      // An unknown personal lift must never use a demo mapping.
      return { ...exercise, muscles: muscles ?? {} }
    })
    return { ...row, exercises }
  })
  return { rows: mapped, matched }
}
