const PUBLIE=window.PRODUITS||[],BASE=JSON.stringify(PUBLIE);
let brouillon=JSON.parse(BASE),connecte=false;
try{const s=JSON.parse(localStorage.getItem('oh-brouillon'));if(s&&s.base===BASE)brouillon=s.liste;}catch{}
function garder(liste){try{localStorage.setItem('oh-brouillon',JSON.stringify({base:BASE,liste}));}catch{throw new Error('Mémoire du navigateur pleine : téléchargez produits.js et publiez-le.');}brouillon=liste;}
async function reduire(fichier){const img=await createImageBitmap(fichier),k=Math.min(1,600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.75);}
window.apiStatique=async(url,o={})=>{
const methode=o.method||'GET';
if(url==='/api/config')return{whatsapp:'24162098889'};
if(url==='/api/products')return PUBLIE.filter(p=>p.active!==0);
if(url==='/api/auth/me')return{authenticated:connecte};
if(url==='/api/auth/login'){if(JSON.parse(o.body).code!==window.CODE_ADMIN)throw new Error('Code incorrect.');connecte=true;return{};}
if(url==='/api/auth/logout'){connecte=false;return{};}
if(!connecte)throw new Error('Connexion requise.');
if(methode==='GET')return brouillon;
const id=Number(url.split('/')[4]);
if(methode==='DELETE'){garder(brouillon.filter(p=>p.id!==id));return{};}
const d=Object.fromEntries(o.body),ancien=brouillon.find(p=>p.id===id);
const image=d.image&&d.image.size?await reduire(d.image):ancien?.image||'';
const p={id:id||Date.now(),name:d.name.trim(),category:d.category,description:d.description.trim(),price:Number(d.price),stock:Number(d.stock),active:Number(d.active),image};
garder(ancien?brouillon.map(x=>x.id===id?p:x):[p,...brouillon]);return{};};
document.querySelector('#publier').onclick=()=>{const t='window.CODE_ADMIN = '+JSON.stringify(window.CODE_ADMIN)+';\nwindow.PRODUITS = '+JSON.stringify(brouillon)+';\n';const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/javascript'}));a.download='produits.js';a.click();};
