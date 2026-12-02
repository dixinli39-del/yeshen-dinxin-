const L=c=>{c/=255;return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const Y=a=>0.2126*L(a[0])+0.7152*L(a[1])+0.0722*L(a[2]);
const cr=(a,b)=>{const x=Y(hx(a)),y=Y(hx(b));return ((Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)).toFixed(2)};
const bg='#dad7ff'; // 218,215,255 hero 渐变上的最差点
console.log('hero lavender', cr('#5a618f',bg), cr('#4d5486',bg), cr('#464d7d',bg), cr('#08688f',bg), cr('#06607f',bg), cr('#0a5f80',bg));
console.log('same tokens on pure white', cr('#4d5486','#ffffff'), cr('#06607f','#ffffff'), cr('#5b48e8','#ffffff'), cr('#b8285c','#ffffff'), cr('#7d5600','#ffffff'));
console.log('on moon card 255,255,255-ish and bg 244,245,255');
console.log('dark-theme regression check (on #070818): n/a for moon-only tokens');
