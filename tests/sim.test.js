/* 模擬器測試：每個實驗照解答要過關、存檔可還原、show 指令不當機、NAT／ACL／路由行為，最後用固定亂數輸入 12 萬行指令。
   用法：node tests/sim.test.js [實驗代號 "設備|指令" …]，後面的參數會在解答完成後執行並印出結果 */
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
  for(const v of Object.values(n.dev))if(v.kind!=='pc'){v.mode='exec';for(const c of ['show running-config','show ip interface brief','show ip route','show version','show vlan','show vlan brief','show interfaces trunk','show interfaces status','show interface brief','show ip ospf neighbor','show ip ospf neighbors','show ip protocols','show etherchannel summary','show lacp interfaces','show standby brief','show ip bgp summary','show ip bgp','show ip access-lists','show ip ssh','show ip nat translations','show tacacs','show spanning-tree summary','show port-security','show ip dhcp snooping','show wlan summary','show ap tag summary','show wireless profile policy summary','show wireless tag policy summary','show wireless tag site summary'])T(typeof v.exec(c).out==='string',c)}
}
// 每個實驗：解答重做一次仍要過關；running-config 貼回全新設備不可被拒絕
for(const d of NL.labs){const L=new NL.Lab(d);for(let i=0;i<2;i++)for(const[k,t]of Object.entries(d.sol))for(const c of t.split('\n')){const r=L.dev[k].exec(c);T(!r.err,d.id+' 重做 '+c)}
 d.tasks.forEach((t,i)=>T(t[1](L),d.id+' 重做後任務 '+(i+1)));
 const M=new NL.Lab(d);for(const[k,v]of Object.entries(L.dev)){if(v.kind==='pc')continue;const t=M.dev[k];for(const c of['enable','configure terminal'])t.exec(c);
  for(const l of v.running().split('\n')){const c=l.trim();if(c==='end'||c.includes('<已加密>'))continue;const r=t.exec(c);T(!r.err,d.id+' '+k+' 貼回設定 '+c)}}}
// 在介面模式輸入 do configure terminal，之後的設定仍要寫進同一個介面
{const L=new NL.Lab(NL.labs[0]),R=L.dev.R1;for(const c of['enable','conf t','interface g0/0','do conf t','ip address 10.1.10.1 255.255.255.0'])R.exec(c);T(R.lines('interface GigabitEthernet0/0').some(x=>x.startsWith('ip address'))&&!R.lines('').some(x=>x.startsWith('ip address')),'do conf t 後設定寫錯位置')}
// NAT 與標準 ACL 的行為
{
  const L=new NL.Lab(NL.labs.find(l=>l.id==='nat')),R=L.dev.R1,run=(d,t)=>t.split('|').forEach(c=>{const r=d.exec(c);T(!r.err,'nat 指令 '+c+' '+r.out)});
  run(R,'enable|conf t|ip route 0.0.0.0 0.0.0.0 203.0.113.1|end');
  let r=L.ping('PC1','198.51.100.80');T(!r.ok&&/ISP 沒有到 10\.1\.10\.5/.test(r.why),'沒有 NAT 時應該是回程失敗：'+r.why);
  run(R,'conf t|access-list 1 permit 10.1.10.0 0.0.0.255|ip nat inside source list 1 interface g0/1 overload|end');T(!L.ok('PC1','198.51.100.80'),'沒有標 inside／outside 不可轉換');
  run(R,'conf t|interface g0/0|ip nat inside|interface g0/2|ip nat inside|interface g0/1|ip nat outside|end');
  T(L.ok('PC1','198.51.100.80'),'PAT 後應該通');T(!L.ok('PC2','198.51.100.80'),'ACL 沒有允許的來源不可轉換');
  T(/203\.0\.113\.2:\d+ +10\.1\.10\.5/.test(R.exec('show ip nat translations').out),'轉換表');T(L.ok('PC1','10.1.20.5'),'inside 之間不需要 NAT');T(!L.ok('WEB','10.1.10.5'),'外部不能直接連到私有位址');
  run(R,'conf t|ip nat inside source static 10.1.20.5 203.0.113.2|end');T(L.ping('WEB','203.0.113.2').path.includes('PC2'),'靜態 NAT 要把外部連線送到內部主機');
  run(R,'clear ip nat translation *|conf t|interface g0/1|no ip nat outside|end');T(!L.ok('PC1','198.51.100.80'),'移除 outside 後不可轉換');
  run(R,'conf t|access-list 5 deny 10.1.10.0 0.0.0.255|access-list 5 permit any|interface g0/2|ip access-group 5 out|end');
  T(!L.ok('PC1','10.1.20.5'),'標準 ACL deny');T(/Standard IP access list 5/.test(R.exec('show ip access-lists').out),'顯示標準 ACL');
}
// 浮動靜態路由：主線恢復後要換回來
{
  const d=NL.labs.find(l=>l.id==='floating'),L=new NL.Lab(d);for(const[k,t]of Object.entries(d.sol))t.split('\n').forEach(c=>L.dev[k].exec(c));
  T(/via 10\.0\.21\.2/.test(L.dev.R1.exec('show ip route').out),'主線中斷要走備援');['conf t','interface g0/1','no shutdown','end'].forEach(c=>L.dev.R1.exec(c));
  const o=L.dev.R1.exec('show ip route').out;T(/via 10\.0\.12\.2/.test(o)&&!/via 10\.0\.21\.2/.test(o),'主線恢復要換回');
}
// 移除設定、存檔與查表指令
{
  const L=new NL.Lab(NL.labs.find(l=>l.id==='basic')),R=L.dev.R1,run=(d,t)=>t.split('|').map(c=>{const r=d.exec(c);T(!r.err,'指令 '+c+'：'+r.out);return r}).pop();
  T(run(R,'en').said==='enable'&&run(R,'conf t').said==='configure terminal','縮寫要還原成完整指令');
  run(R,'access-list 1 permit host 10.1.10.5|access-list 1 deny any|username admin privilege 15 secret Practice123');T(/access-list 1 /.test(R.running()),'標準 ACL 沒有寫進設定');
  run(R,'no access-list 1|no username admin');T(!/access-list 1 |username admin/.test(R.running()),'no 之後設定還在');T(R.exec('nonsense').err,'錯誤指令要回報');
  run(R,'interface g0/0|ip address 10.1.10.1 255.255.255.0|no shutdown|end|write');
  T(!/10\.1\.10\.1/.test(L.dev.PC1.exec('arp -a').out),'還沒通訊時 ARP 表是空的');T(L.dev.PC1.exec('ping 10.1.10.1').ok,'PC1 要能 ping 到閘道');
  T(/10\.1\.10\.1/.test(L.dev.PC1.exec('arp -a').out)&&/10\.1\.10\.5/.test(run(R,'show ip arp').out),'通訊後要學到 ARP');
  const V=new NL.Lab(NL.labs.find(l=>l.id==='vlan'));for(const[k,t]of Object.entries(V.def.sol))t.split('\n').forEach(c=>V.dev[k].exec(c));
  const pc=Object.values(V.dev).filter(x=>x.kind==='pc'),sw=Object.values(V.dev).find(x=>/SW/.test(x.name));for(const a of pc)for(const b of pc)if(a!==b)V.ping(a.name,V.def.devs[b.name].ip.split('/')[0]);
  sw.exec('end');T(/DYNAMIC/i.test(run(sw,'show mac address-table').out),'交換器要學到 MAC');run(sw,'clear mac address-table dynamic');T(!/DYNAMIC/i.test(run(sw,'show mac address-table').out),'清空後 MAC 表要是空的');
}
// 模糊測試
const W='show ip ospf route int interface g0/0 g0/1 g0/0.10 vlan 10 20 no switchport mode access trunk allowed add all lag 1 1/1/1 1/1/2 router bgp 65001 vsf member secondary-member link 1 2/1/25 aaa authentication dot1x default group radius server key mab open network neighbor 10.1.1.1 255.255.255.0 0.0.0.255 area 0 shutdown exit end conf t do ping address encapsulation dot1q permit deny any host eq 22 access-list extended X <script> ? 999999999999 standby priority preempt channel-group active range - , 10-20 passive-interface default hostname routing secret __proto__ constructor po1 lo0 loopback 0 10.1.1.1/24 ip name description wlan HOME policy PP wireless profile tag site flex ap 0011.2233.4455 security wpa wpa3 sae akm psk set-key ascii local-site central switching port-security maximum snooping dhcp inspection arp trust dhcpv4-snooping port-access nat inside outside source static overload access-list tacacs login scp enable clear translation *'.split(' ');
let seed=7;const R=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
let k=0;const t0=Date.now();
for(let j=0;j<120000;j++){ if(j%400===0){var L=new NL.Lab(NL.labs[k++%NL.labs.length]);}
 const ds=Object.values(L.dev),d=ds[Math.floor(R()*ds.length)];const s=Array.from({length:1+Math.floor(R()*7)},()=>W[Math.floor(R()*W.length)]).join(' ');
 try{ if(R()<.1)d.exec('conf t');const r=d.exec(s);if(typeof r.out!=='string')throw Error('no out');d.help(s);d.complete(s);d.prompt();if(j%50===0){L.def.tasks.forEach(t=>t[1](L));new NL.Lab(L.def,JSON.parse(JSON.stringify(L.dump())))}}catch(e){bad++;console.log('CRASH',d.name,d.mode,s,e.stack.split('\n').slice(0,4).join('|'));if(bad>12)break}}
console.log('fuzz ms',Date.now()-t0,'問題數',bad);
process.exitCode = bad ? 1 : 0;
