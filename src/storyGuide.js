import {people,stories,resources} from './stories.js'
import {distance} from './land.js'
import {gate} from './villageMap.js'

// A suggestion is read-only. It follows the live location of a visitor,
// but never accepts a quest or changes a saved selection on its own.
export function nextStory(g){
 const v=g.valley,j=g.journal
 if(!v?.state||!j)return -1
 if(v.step())return v.state.active
 if(g.activated?.size!==5||v.state.festival||j.current&&j.marks.has('chapterFirst'))return -1
 if(v.ready())return 6
 const partial=v.steps.findIndex((n,i)=>n>0&&!v.done(i))
 return partial>=0?partial:v.steps.findIndex((_,i)=>!v.done(i))
}

export function storyGuide(g){
 const v=g.valley,j=g.journal
 if(!v?.state||!j.enabled||j.override||g.farm?.pin||g.village?.guardian?.guide())return
 const i=nextStory(g)
 if(i<0){
  if(!v.state.festival||j.current&&j.marks.has('chapterFirst'))return
  const bloom=g.village?.s?.guardian?.bloom
  return {story:true,index:-1,title:bloom?'A living valley':'The Heart Tree',chapter:bloom?'Free roam':'Guardian of the Valley',
   tip:bloom?'Living world · Find a new event':'Living world → Guardian · Earn seals',target:bloom?g.village.events.target():gate}
 }
 const [key,action,,,cost]=v.step(i),final=i===6
 const chapter=final?'The lantern festival':people[i].name+'  ·  '+(v.steps[i]+1)+' / '+stories[i].length
 let target=v.goal(i)
 const where=v.zone?v.pos:g.p
 const missing=v.missing(cost)
 const near=target&&distance(where,target)<3.3&&v.near()===target
 let tip,touch
 if(g.inside)tip='Leave through the front door'
 else if(!target||target.key==='exit'){
  tip='Tab   Leave for the next stop';touch='Tap Exit for the next stop'
 }else if(missing&&key===target.key){
  const need=cost[missing]-v.count(missing)
  tip=missing==='wood'?'Chop a tree · '+need+' more wood':missing==='fruit'?'Harvest '+need+' fruit from a plot':'Gather '+need+' more · '+resources[missing]
  if(v.zone){touch='Tap Exit · '+tip;tip='Tab   Leave · '+tip}
  else if(missing==='wood'){
   const drop=g.drops?.nearest(16,item=>item.tree)
   if(drop)tip='Walk over the dropped wood'
   target=drop||g.farm.nearest?.(g.items,item=>item.tree&&!item.felled)||target
  }else if(missing==='fruit'){
   target=g.farm.nearest?.(g.farm.beds,bed=>bed.crop>=0)||target
  }
 }else if(near){
  tip='E   '+target.name;touch='Tap Visit · '+target.name
 }else{
  const place=key==='chihiro'&&v.steps[0]===0&&!target.outing?'Lantern Village':final?'Dreaming Peak':target.name
  tip=place+' · '+Math.round(distance(where,target))+' m'
 }
 return {story:true,index:i,chapter,title:final?'Light the lanterns':action,tip,touch:touch||tip,target}
}
