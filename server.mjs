// NonenKart LAN server. Node 22+, npm install ws
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {WebSocketServer} from 'ws';
import {randomUUID} from 'node:crypto';
const clients=new Map();let phase='lobby',startAt=0;
const server=http.createServer(async(req,res)=>{try{const html=await readFile(new URL('./preview/index.html',import.meta.url));res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)}catch{res.writeHead(500);res.end('Missing game')}});const wss=new WebSocketServer({server,maxPayload:4096});
function send(ws,msg){if(ws.readyState===1&&ws.bufferedAmount<65536)ws.send(JSON.stringify(msg))}
function broadcast(msg){for(const ws of clients.keys())send(ws,msg)}
wss.on('connection',ws=>{if(clients.size>=30){ws.close(1013,'Room full');return}const p={id:randomUUID(),name:'Gast',state:null,last:0};clients.set(ws,p);send(ws,{type:'welcome',id:p.id,phase,startAt});ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=='object')return;if(m.type==='join'&&typeof m.name==='string'){p.name=m.name.trim().slice(0,14)||'Gast'}if(m.type==='state'&&Date.now()-p.last>=40&&Array.isArray(m.pose)&&m.pose.length===5&&m.pose.every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<10000)){p.last=Date.now();p.state=m.pose}});ws.on('close',()=>clients.delete(ws));ws.on('error',()=>clients.delete(ws))});
setInterval(()=>broadcast({type:'snapshot',phase,startAt,players:[...clients.values()].map(({id,name,state})=>({id,name,state}))}),100);
server.listen(8000,'0.0.0.0',()=>console.log('NonenKart LAN: http://localhost:8000'));
