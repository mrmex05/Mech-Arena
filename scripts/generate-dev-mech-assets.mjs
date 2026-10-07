import {mkdirSync,writeFileSync} from "node:fs";
import {deflateSync} from "node:zlib";
const dirs=[['n',-Math.PI/2],['ne',-Math.PI/4],['e',0],['se',Math.PI/4],['s',Math.PI/2],['sw',3*Math.PI/4],['w',Math.PI],['nw',-3*Math.PI/4]],size=96;
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc(buf){let c=0xffffffff;for(const b of buf)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function chunk(type,data){const t=Buffer.from(type),len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([len,t,data,sum]);}
function png(angle){const raw=Buffer.alloc((size*4+1)*size);function pixel(x,y,r,g,b,a){if(x<0||y<0||x>=size||y>=size)return;const i=y*(size*4+1)+1+x*4;raw[i]=r;raw[i+1]=g;raw[i+2]=b;raw[i+3]=a;}function inside(x,y){const dx=x-48,dy=y-48,c=Math.cos(-angle),s=Math.sin(-angle),lx=dx*c-dy*s,ly=dx*s+dy*c;return (lx>-23&&lx<14&&Math.abs(ly)<16)||(lx>=14&&lx<31&&Math.abs(ly)<(31-lx)*.95);}for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(inside(x,y)){const edge=!inside(x+2,y)||!inside(x-2,y)||!inside(x,y+2)||!inside(x,y-2);pixel(x,y,edge?22:60,edge?45:194,edge?63:232,255);}const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=6;return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);}
mkdirSync('assets/mechs/light',{recursive:true});for(const[name,angle]of dirs)writeFileSync(`assets/mechs/light/${name}.png`,png(angle));
console.log('Generated eight 96x96 transparent development sprites in assets/mechs/light');
