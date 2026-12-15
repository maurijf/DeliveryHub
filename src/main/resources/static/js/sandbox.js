// Explicit ?demo mode: sample interactions in this browser only. No real authentication.
const profiles = {
    sofia:['Sofía López',true], lucas:['Lucas Ruiz',false],
    ana:['Ana Díaz',false], norte:['Martín Paz',true]
};
const initial={orders:['Dos pizzas grandes','Caja de medialunas','Carpeta firmada'].map((description,i)=>({
    id:i+1,description,company:i===2?'Mensajería Norte':'Distrito Sur',driver:'',driverName:'',
    status:'AVAILABLE',instructions:'Entregar en recepción',phone:'',
    pickup:{lat:-32.8895,lng:-68.8458},destination:{lat:-32.884-i*.005,lng:-68.852+i*.006}
})),history:[]};
export function simulate(data,token){
    const {action,id,reason}=data;
    if(action==='logout')return {ok:true};
    if(action==='login')token=data.username;
    if(!Object.hasOwn(profiles,token))return {expired:true,error:'Usá una cuenta de ejemplo'};
    if(action==='register')return {error:'La creación de usuarios requiere el servidor Java.'};
    const [name,manager]=profiles[token];
    const company=token==='norte'?'Mensajería Norte':'Distrito Sur';
    const state=JSON.parse(localStorage.getItem('dh-sample')||'null')||initial;
    if(action!=='list'&&action!=='login'){
        let job=state.orders.find(j=>j.id===id&&j.company===company);
        if(action==='create'){
            job={...data,id:state.orders.length+1,status:'AVAILABLE',company,driver:'',driverName:''};
            state.orders.push(job);
        }else{
            if(!job || (action==='accept'&&job.status!=='AVAILABLE'))return {error:'Actualizá la lista'};
            job.status={accept:'ACCEPTED',pickup:'PICKED_UP',deliver:'DELIVERED',interrupt:'INTERRUPTED',
                release:'AVAILABLE',return:'AVAILABLE',cancel:'CANCELLED'}[action];
            if(action==='accept'){job.driver=token;job.driverName=name}
            if(job.status==='AVAILABLE'){job.driver='';job.driverName=''}
        }
        const active=state.orders.filter(j=>j.driver===token&&['ACCEPTED','PICKED_UP','INTERRUPTED'].includes(j.status)).length;
        state.history.push({company,id:job.id,actor:name,action,reason,active,at:new Date().toISOString()});
        localStorage.setItem('dh-sample',JSON.stringify(state));
    }
    return {token:action==='login'?token:undefined,username:token,company,manager,name,mode:'Simulación local',
        orders:state.orders.filter(j=>j.company===company&&(manager||j.status==='AVAILABLE'||j.driver===token)),
        history:state.history.filter(e=>e.company===company)};
}
