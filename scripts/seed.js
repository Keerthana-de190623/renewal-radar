const { write } = require('../src/store');
const offset = (n) => { const d=new Date(); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); };
write([
 {id:'demo-streaming',type:'subscription',name:'Streaming service',amount:14.99,dueDate:offset(5),cycle:'monthly',reminderDays:3,category:'Entertainment',notes:'Demo item; check usage before renewal.',active:true,lastUsedAt:offset(-42),lastCheckIn:offset(-42)},
 {id:'demo-electric',type:'bill',name:'Electricity bill',amount:76,dueDate:offset(12),cycle:'monthly',reminderDays:5,category:'Home',notes:'Demo item.',active:true,lastUsedAt:null,lastCheckIn:null},
 {id:'demo-passport',type:'document',name:'Passport expiry',amount:0,dueDate:offset(54),cycle:'one-time',reminderDays:60,category:'Travel',notes:'Demo item.',active:true,lastUsedAt:null,lastCheckIn:null},
 {id:'demo-warranty',type:'warranty',name:'Laptop warranty',amount:0,dueDate:offset(-4),cycle:'one-time',reminderDays:30,category:'Electronics',notes:'Demo item; already expired.',active:true,lastUsedAt:null,lastCheckIn:null},
 {id:'demo-cloud',type:'subscription',name:'Cloud storage',amount:2.99,dueDate:offset(28),cycle:'monthly',reminderDays:7,category:'Digital',notes:'Demo item.',active:true,lastUsedAt:offset(-3),lastCheckIn:offset(-3)}
]); console.log('Wrote 5 demo items to local data.');
