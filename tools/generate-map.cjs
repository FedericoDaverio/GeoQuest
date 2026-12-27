const fs=require('fs'),vm=require('vm'),dir=require('path').resolve(__dirname,'..'),d3=require(dir+'/d3.min.js');
const {COUNTRIES,WORLD}=vm.runInNewContext(fs.readFileSync(dir+'/tools/data.js','utf8')+';({COUNTRIES,WORLD})');
const projection=d3.geoNaturalEarth1().fitExtent([[16,12],[984,494]],{type:'Sphere'}),path=d3.geoPath(projection).digits(2);
const dist=(p,a,b)=>{let dx=b[0]-a[0],dy=b[1]-a[1],t=(dx||dy)?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy))):0;return (p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2};
function simplify(pts,tol){if(pts.length<=4)return pts;let marked=new Uint8Array(pts.length);marked[0]=marked[pts.length-1]=1;let stack=[[0,pts.length-1]],t2=tol*tol;while(stack.length){let [a,b]=stack.pop(),max=t2,index=-1;for(let j=a+1;j<b;j++){let v=dist(pts[j],pts[a],pts[b]);if(v>max){max=v;index=j}}if(index>=0){marked[index]=1;stack.push([a,index],[index,b])}}let out=pts.filter((p,i)=>marked[i]);return out.length>=4?out:pts;}
function level(s,tol){return Array.from(s.matchAll(/M([^Z]+)Z/g),m=>{const pts=m[1].split('L').map(v=>v.split(',').map(Number));if(pts.length<4)return m[0];const closed=[...pts,pts[0]];const p=simplify(closed,tol).slice(0,-1);return 'M'+p.map(v=>v.join(',')).join('L')+'Z'}).join('')||s}
const data=WORLD.features.map(f=>{const full=path(f)||'';return {properties:{id:f.properties.id},bounds:path.bounds(f),centroid:path.centroid(f),low:level(full,.22),mid:level(full,.065),full}});
fs.writeFileSync(dir+'/map-data.js','const COUNTRIES='+JSON.stringify(COUNTRIES)+';\nconst MAP_FEATURES='+JSON.stringify(data)+';\nconst MAP_GRID='+JSON.stringify(path(d3.geoGraticule10()))+';\n');
console.log(data.length,fs.statSync(dir+'/map-data.js').size, data.reduce((s,f)=>s+f.low.length,0),data.reduce((s,f)=>s+f.full.length,0));
