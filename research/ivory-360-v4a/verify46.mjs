import fs from 'node:fs'

// At the shared angles the front and footwear remain byte-identical.
// The interpolated half-angles are checked separately in check.mjs.
export function verify46(root,i,rgb){
  if(rgb.length!==400*960*3)throw Error('Invalid frame '+i)
  if(i%2)return
  const j=i/2,name=String(j).padStart(3,'0')+'.rgb'
  const old=fs.readFileSync(root+'sequence45/'+name)
  if(!rgb.equals(fs.readFileSync(root+'pass46/'+name)))throw Error('Changed base frame '+i)
  if(i===0&&!rgb.equals(fs.readFileSync(root+'keys/0.rgb')))throw Error('Changed front pose')
  const same=(a,b)=>old.subarray(a*1200,b*1200).equals(rgb.subarray(a*1200,b*1200))
  if(!same(784,960))throw Error('Changed shoes '+i)
  if(!same(0,80))throw Error('Changed crown '+i)
  const profile=j>24&&j<36,jaw=j>168&&j<180
  if(!profile&&!jaw&&!same(0,147))throw Error('Changed head outside face transitions '+i)
  if(profile||jaw){
    const [left,right]=profile?[137,189]:[210,275]
    for(let y=80;y<147;y++)for(let x=0;x<400;x++){
      if(x>=left&&x<right)continue
      const k=(y*400+x)*3
      if(old[k]!==rgb[k]||old[k+1]!==rgb[k+1]||old[k+2]!==rgb[k+2])throw Error('Outside mask '+i)
    }
  }
}
