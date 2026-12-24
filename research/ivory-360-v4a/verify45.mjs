import fs from 'node:fs'
// The calibration changes the torso at 15 source angles. Check the
// original stops against the input and verify the locked bands in *all*
// output frames, including the intermediates.
export function verify45(root,i,rgb){
  const src=fs.readFileSync(root+'sequence44/'+String(i).padStart(3,'0')+'.rgb')
  if(i%12===0&&!src.equals(fs.readFileSync(root+'keys/'+i/12+'.rgb')))
    throw Error('Unexpected input stop '+i)
  if(rgb.length!==400*960*3||src.length!==rgb.length)throw Error('Invalid frame '+i)
  if(i===0&&!src.equals(rgb))throw Error('Changed front pose')
  const same=(start,end)=>src.subarray(start*1200,end*1200).equals(rgb.subarray(start*1200,end*1200))
  if(!same(0,147)||!same(784,960))throw Error('Head or footwear changed '+i)
}
