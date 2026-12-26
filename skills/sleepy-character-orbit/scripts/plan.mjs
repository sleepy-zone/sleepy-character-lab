// Each strip shares its endpoints with its neighbours. Keep only one of each
// endpoint when assembling the final circle, never crossfade mismatched poses.
export function plan(notes) {
  const base = `Make one clean turntable calibration strip for a 360° viewer. Image 1 is the only source of the subject's identity, pose, outfit and style. Match facial features, proportions, distinctive asymmetries, materials and art medium. ${notes}
Output a wide 2.4:1 landscape image with EXACTLY FIVE equally tall full-length views in ONE horizontal row. Highest available detail. Center one person in each fifth, leave clear white gaps. White #ffffff studio background, no shadows, ground, lines, typography or labels. Leave 4% above the hair and below the soles. No cropping. Identical soft light, scale, camera height and long-lens perspective across views. Preserve one frozen pose including gaze, hands, fingers, feet, hair and folds. Move only the camera around the vertical axis. No walking, mirroring, swapping hands, redesign or looking at the camera.
`
  const tasks = []
  for (const [id, side, opposite] of [['a', 'LEFT', 'RIGHT'], ['d', 'RIGHT', 'LEFT']]) {
    tasks.push({id, refs:id==='a'?['reference']:['reference','a.png'], prompt:base+
      (id==='d'?'Start with an exact copy of the FIRST, leftmost frontal pose in image 2. Then turn the OTHER way. Both shoulders and both eyes should still be visible in view 2. Only the last figure is in true profile. ':'')+
      `Only the FRONT quarter turning toward screen ${side}. Left-to-right order: (1) full front facing camera; (2) 22.5° a little toward screen ${side}; (3) 45° diagonal toward screen ${side}; (4) 67.5° almost profile; (5) 90° pure profile facing the ${side} edge, nose and toes pointing ${side}, back to ${opposite}. No rear views.`})
  }
  for (const [id, side] of [['b','LEFT'], ['c','RIGHT']]) {
    tasks.push({id, refs:id==='b'?['reference','a.png']:['reference','d.png','b.png'], prompt:base+
      'Image 2 fixes the START pose, its rightmost figure. '+
      (id==='c'?'Image 3 fixes the END pose and back design, its rightmost figure. ':'')+
      `Continue only from the SIDE toward the BACK. Left-to-right order: (1) exact final 90° profile of image 2, facing screen ${side}; (2) 112.5° near profile turning away toward screen ${side}; (3) 135° rear three-quarter facing away toward screen ${side}; (4) 157.5° almost back; (5) 180° full straight back, both shoulders from behind. No front views. No visible face in the last two views.`})
  }
  return tasks
}
