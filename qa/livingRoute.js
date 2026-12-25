export async function livingRoute({g,click,snap,check}){
 const t=g.village,v=t.v,f=g.farm
 const hit=id=>click('#valley [data-act="'+id+'"]')
 const open=()=>{g.press('KeyU');hit('field/wildlife')}
 const field=id=>hit('field/'+id)
 const width=()=>v.dialog.scrollWidth<=v.dialog.clientWidth+2
 f.wood=200;f.fruit=[100,0,0];v.bag.coin=250;g.seeds=500
 g.mode=0;g.clock.auto=false
 open();check('Field guide opens',width())
 field('wildlife:go:0');await snap()
 check('Reach the deer',v.near()?.key==='field:wildlife:look:0')
 g.press('KeyE');field('wildlife:build:0');field('wildlife:feed:0')
 check('Feeder',t.s.wildlife.nests[0].trust===1&&width());hit('back')
}
