const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 require('fs').mkdirSync('out',{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:840,height:400}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>window.Native={stream:()=>state('playing'),end:()=>state('idle'),screen:v=>window.wide=v,energy:()=>40,low:()=>0});
 await p.goto(require('url').pathToFileURL(process.cwd()+'/assets/index.html').href);
 await p.locator('article b').first().click();
 await p.waitForTimeout(3000);assert.equal(await p.evaluate(()=>full),false);
 await p.waitForTimeout(1300);assert.equal(await p.evaluate(()=>full&&wide),true);
 assert.equal(await p.evaluate(()=>{
   songChanged(current.u[idx],'Oli Death Band – Ace of Acid');
   songChanged('old','wrong');
   const seen=new Set();
   for(let i=0;i<20;i++){
     nextGuest=0;surprise(1);seen.add(guest.kind[0]);crossing(1+guest.duration/2);
   }
   for(const kind of ['spin','bang','slide']){
     trick={kind,id:0,start:0};musician(160,255,0,'guitar',.8,.5)
   }
   trick=null;nextGuest=nextTrick=1000;
   guest={kind:animals[8],start:performance.now()/1000-1.6,duration:3.2,dir:1};
   return title==='Oli Death Band – Ace of Acid'&&seen.size===20&&band.some(m=>m[3]===4);
 }),true);
 await p.waitForTimeout(70);
 await p.screenshot({path:'out/live.png'});
 assert.equal(await p.evaluate(()=>{
   guest=null;trick=null;moves=[];nextFan=0;
   const now=performance.now()/1000;
   fanCue(now);
   if(!fan||Math.abs(kickPose(now+1.55)-1)>.001)return false;
   for(let i=0;i<165;i++)crowdSurf(now+i/60);
   fan.start=now-1.48;
   return true;
 }),true);
 await p.waitForTimeout(45);
 await p.screenshot({path:'out/kick.png'});
 await p.click('#return');
 await p.waitForTimeout(4200);
 assert.equal(await p.evaluate(()=>!wide&&!full&&statusNow==='playing'),true);
 await p.click('canvas');await p.keyboard.press('Enter');
 assert.equal(await p.evaluate(()=>!full),true);
 for(const gap of [12,8]){
 const actual=await p.evaluate(gap=>{
 resetTempo();sync(true);
 for(let i=0;i<gap*14;i++){Native.low=()=>i%gap===0?36:4;dance(i*.05,true)}
 const result=[fast,moves.some(m=>m.flip),moves.some(m=>!m.flip)];
 resetTempo();return result;
 },gap);
 assert.deepEqual(actual,Array(3).fill(gap===8));
 }
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})()
