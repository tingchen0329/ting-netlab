global.window=globalThis;const A=require('path').join(__dirname,'..','/');
require(A+'sim.js');require(A+'labs.js');
let bad=0;const T=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}};
for(const d of NL.labs){
  let n=new NL.Lab(d);
  const pre=d.tasks.map(t=>!!t[1](n));T(!pre.every(Boolean),d.id+' 一開始就全過');
  for(const [dev,txt] of Object.entries(d.sol)) for(const l of txt.split('\n')){const r=n.dev[dev].exec(l);T(!r.err,`${d.id} ${dev} ${l}: ${r.out}`)}
  d.tasks.forEach((t,i)=>T(t[1](n),`${d.id} 任務${i+1} 解答後未通過`));
  const m=new NL.Lab(d,JSON.parse(JSON.stringify(n.dump())));d.tasks.forEach((t,i)=>T(t[1](m),`${d.id} 任務${i+1} 還原後未通過`));
  console.log(d.id,'初始通過',pre.filter(Boolean).length,'/',pre.length);
  if(process.argv[2]===d.id)for(const [x,c] of process.argv.slice(3).map(s=>s.split('|')))console.log(n.dev[x].prompt(),c,'\n'+n.dev[x].exec(c).out,'\n');
  // 所有 show 指令不可拋錯
  for(const v of Object.values(n.dev))if(v.kind!=='pc'){v.mode='exec';for(const c of ['show running-config','show ip interface brief','show ip route','show version','show vlan','show vlan brief','show interfaces trunk','show interfaces status','show interface brief','show ip ospf neighbor','show ip ospf neighbors','show ip protocols','show etherchannel summary','show lacp interfaces','show standby brief','show ip bgp summary','show ip bgp','show ip access-lists','show ip ssh','show spanning-tree summary','show port-security','show ip dhcp snooping','show wlan summary','show ap tag summary','show wireless profile policy summary','show wireless tag policy summary','show wireless tag site summary'])T(typeof v.exec(c).out==='string',c)}
}
// 模糊測試
const W='show ip ospf route int interface g0/0 g0/1 g0/0.10 vlan 10 20 no switchport mode access trunk allowed add all lag 1 1/1/1 1/1/2 router bgp 65001 vsf member secondary-member link 1 2/1/25 aaa authentication dot1x default group radius server key mab open network neighbor 10.1.1.1 255.255.255.0 0.0.0.255 area 0 shutdown exit end conf t do ping address encapsulation dot1q permit deny any host eq 22 access-list extended X <script> ? 999999999999 standby priority preempt channel-group active range - , 10-20 passive-interface default hostname routing secret __proto__ constructor po1 lo0 loopback 0 10.1.1.1/24 ip name description wlan HOME policy PP wireless profile tag site flex ap 0011.2233.4455 security wpa wpa3 sae akm psk set-key ascii local-site central switching port-security maximum snooping dhcp inspection arp trust dhcpv4-snooping port-access'.split(' ');
let seed=7;const R=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
let k=0;const t0=Date.now();
for(let j=0;j<120000;j++){ if(j%400===0){var L=new NL.Lab(NL.labs[k++%NL.labs.length]);}
 const ds=Object.values(L.dev),d=ds[Math.floor(R()*ds.length)];const s=Array.from({length:1+Math.floor(R()*7)},()=>W[Math.floor(R()*W.length)]).join(' ');
 try{ if(R()<.1)d.exec('conf t');const r=d.exec(s);if(typeof r.out!=='string')throw Error('no out');d.help(s);d.complete(s);d.prompt();if(j%50===0){L.def.tasks.forEach(t=>t[1](L));new NL.Lab(L.def,JSON.parse(JSON.stringify(L.dump())))}}catch(e){bad++;console.log('CRASH',d.name,d.mode,s,e.stack.split('\n').slice(0,4).join('|'));if(bad>12)break}}
console.log('fuzz ms',Date.now()-t0,'問題數',bad);
process.exitCode = bad ? 1 : 0;
