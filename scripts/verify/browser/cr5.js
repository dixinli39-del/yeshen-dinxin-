const L=c=>{c/=255;return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const Y=a=>0.2126*L(a[0])+0.7152*L(a[1])+0.0722*L(a[2]);
const cr=(a,b)=>{const x=Y(hx(a)),y=Y(hx(b));return ((Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)).toFixed(2)};
console.log('faint candidates: flat#070818 | card#14162a | glow#233259 | vs dim #9aa3d0');
['#8b96c4','#8f9ac9','#929dcf','#96a1d4','#9aa3d0'].forEach(c=>console.log(' ',c,cr(c,'#070818'),cr(c,'#14162a'),cr(c,'#233259')));
console.log('dim on glow', cr('#9aa3d0','#233259'));
