const {Engine, Bodies, Body, Composite, Events, Vertices}=Matter;
const engine=Engine.create({positionIterations:8});
const ctx=board.getContext('2d');
const heights=[36,46,58,72,88,106,128,154];
const actors=sprites.map((s,i)=>{
  const img=new Image();
  img.src=s.url;
  const scale=heights[i]/Math.max(s.w,s.h);
  const vertices=s.hull.map(([x,y])=>({x:x*scale,y:y*scale}));
  return {img,vertices,center:Vertices.centre(vertices),w:s.w*scale,h:s.h*scale};
});
const fixed={isStatic:true,friction:.45};
Composite.add(engine.world,[Bodies.rectangle(200,535,460,50,fixed),Bodies.rectangle(-25,170,50,750,fixed),Bodies.rectangle(425,170,50,750,fixed)]);
let pieces=new Set(), merges=[], current,next,aim,points,cooldown,ended,spin;
function choose(){return Math.floor(Math.random()*3)}
function reset(){
  for(const b of pieces)Composite.remove(engine.world,b);
  pieces.clear();Engine.clear(engine);merges=[];current=next=points=cooldown=0;spin=1;aim=200;ended=false;
  score.textContent=0;preview.src=actors[next].img.src;if(over.open)over.close();
}
function addPiece(l,x,y,angle=0){
  const body=Bodies.fromVertices(x,y,[actors[l].vertices.map(v=>({...v}))],{friction:.48,frictionAir:.006,restitution:.18});
  body.level=l;body.danger=0;Body.setAngle(body,angle);pieces.add(body);Composite.add(engine.world,body);return body;
}
function setAim(x){
  spin=x===aim?spin:Math.sign(x-aim);
  const a=actors[current];aim=Math.max(a.center.x+2,Math.min(398-a.w+a.center.x,x));
}
function drop(){
  if(ended||cooldown)return;
  const b=addPiece(current,aim,32);
  Body.setAngularVelocity(b,spin*.024);Body.setVelocity(b,{x:spin*.38,y:.3});
  current=next;next=choose();preview.src=actors[next].img.src;cooldown=25;setAim(aim);
}
Events.on(engine,'collisionStart',event=>{
  for(const {bodyA:a,bodyB:b} of event.pairs){
    if(pieces.has(a)&&a.level===b.level)merges.push([a,b]);
  }
});
function step(){
  if(ended)return;
  cooldown=Math.max(0,cooldown-1);Engine.update(engine,1000/60);
  for(const [a,b] of merges){
    if(!pieces.has(a)||!pieces.has(b))continue;
    for(const old of [a,b]){pieces.delete(old);Composite.remove(engine.world,old)}
    const l=a.level+1;
    if(l<actors.length){
      const made=addPiece(l,(a.position.x+b.position.x)/2,(a.position.y+b.position.y)/2,a.angle);
      Body.setAngularVelocity(made,(a.angularVelocity+b.angularVelocity)/2);
    }
    points+=l*(l+1)/2;score.textContent=points;
  }
  merges=[];
  for(const b of pieces){
    b.danger=b.bounds.min.y<82&&b.speed<.45&&b.angularSpeed<.02?b.danger+1:0;
    if(b.danger>=90){ended=true;total.textContent='本场得分 '+points;over.showModal();break}
  }
}
function draw(l,x,y,angle){
  const a=actors[l];if(!a.img.naturalWidth)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(a.img,-a.center.x,-a.center.y,a.w,a.h);ctx.restore();
}
function paint(){
  ctx.clearRect(0,0,400,510);ctx.lineWidth=1;ctx.setLineDash([4,6]);
  ctx.strokeStyle='#cc847d';ctx.beginPath();ctx.moveTo(0,82);ctx.lineTo(400,82);ctx.stroke();
  ctx.strokeStyle='#bcac99';ctx.beginPath();ctx.moveTo(aim,32);ctx.lineTo(aim,510);ctx.stroke();ctx.setLineDash([]);
  for(const b of pieces)draw(b.level,b.position.x,b.position.y,b.angle);
  ctx.globalAlpha=cooldown?.45:1;draw(current,aim,32,0);ctx.globalAlpha=1;
}
