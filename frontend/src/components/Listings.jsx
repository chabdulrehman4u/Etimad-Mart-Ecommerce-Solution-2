import React,{useState} from 'react';

async function encode(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12582912)throw Error('Choose JPG, PNG or WebP files up to 12 MB.');
  const img=await createImageBitmap(file);
  try{
    const canvas=document.createElement('canvas');
    for(const size of [1200,900,640,440]){
      const scale=Math.min(1,size/Math.max(img.width,img.height));
      canvas.width=Math.max(1,Math.round(img.width*scale));
      canvas.height=Math.max(1,Math.round(img.height*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL('image/webp',0.8);
      if(data.startsWith('data:image/webp;')&&data.length<=80000)return data;
    }
    throw Error('Try a smaller image or a browser with WebP support.');
  }finally{img.close()}
}
const button='rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';
const input='block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900';
export default function Listings({api,path,onSaved}){
  const [open,show]=useState(false),[busy,wait]=useState(false),[error,warn]=useState('');
  const [data,set]=useState({categories:[],products:[]}),[query,search]=useState('');
  const [item,edit]=useState(null),[form,change]=useState({}),[group,select]=useState('');
  const patch=values=>change(old=>({...old,...values}));
  async function run(fn){
    wait(true);warn('');
    try{await fn()}catch(e){warn(e.response?.data?.message||e.message)}finally{wait(false)}
  }
  const load=async()=>set((await api.get(path,{withCredentials:true})).data);
  const choose=id=>run(async()=>{
    const {data:p}=await api.get(path+'/'+id,{withCredentials:true});
    const w=p.website||{};
    edit(p);
    select(data.categories.find(c=>c.name===p.category)?.parentCategory||'Other');
    change({title:[p.name,p.model].join(' '),description:'',specifications:p.catalogSpecs||'',slug:'',metaTitle:'',metaDescription:'',video:'',status:'draft',featured:false,gallery:[],cover:-1,revision:0,...w,category:p.category,price:p.websitePrice??0,updatedAt:p.updatedAt??null});
  });
  function save(e){
    e.preventDefault();
    run(async()=>{
      await api.put(path+'/'+item._id,{...form,price:Number(form.price)},{withCredentials:true});
      edit(null);onSaved?.();await load();
    });
  }
  function add(files){
    run(async()=>{
      if(form.gallery.length+files.length>5)throw Error('Up to five extra images.');
      const gallery=[...form.gallery];
      for(const file of files)gallery.push(await encode(file));
      patch({gallery,cover:!item.primary&&form.cover===-1?0:form.cover});
    });
  }
  function remove(i){
    patch({gallery:form.gallery.filter((_,j)=>j!==i),cover:form.cover===i?-1:form.cover>i?form.cover-1:form.cover});
  }
  const field=(label,key,multi=false)=>{
    const Tag=multi?'textarea':'input';
    return <label className="block text-sm font-medium">{label}<Tag className={input} value={form[key]} onChange={e=>patch({[key]:e.target.value})}/></label>
  };
  const groups=[...new Set(data.categories.map(c=>c.parentCategory||'Other'))].sort();
  return <>
    <button type="button" className={button} onClick={()=>{show(true);run(load)}}>Website listings</button>
    {open&&<div role="dialog" aria-modal="true" aria-label="Website listings" style={{position:'fixed',inset:0,zIndex:9999,background:'#0f172a99',overflowY:'auto',padding:'3vh 3vw'}}>
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-left text-gray-900 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <strong>{item?item.name+' · '+item.model:'IMS website listings'}</strong>
          <button type="button" disabled={busy} onClick={()=>{if(item && !window.confirm('Discard unsaved changes?'))return;warn('');item?edit(null):show(false)}}>{item?'Back':'Close'}</button>
        </div>
        {busy&&<p role="status">Working…</p>}
        {!item?<div className="mt-4 space-y-2">
          <input className={input} placeholder="Search by name, model, category or status" value={query} onChange={e=>search(e.target.value)}/>
          {data.products.filter(p=>[p.name,p.model,p.category,p.website?.title,p.website?.status||'draft'].join(' ').toLowerCase().includes(query.trim().toLowerCase())).map(p=>
            <button type="button" key={p._id} disabled={busy} className="flex w-full items-center justify-between gap-2 border-b py-3 text-left" onClick={()=>choose(p._id)}>
              <span>{p.name} · {p.model}<small className="block text-gray-500">{p.category} · {p.stock>0?p.stock+' in stock':'Sold out'}</small></span>
              <span className="text-sm font-semibold capitalize">{p.website?.status||'draft'}</span>
            </button>)}
        </div>:<form onSubmit={save}><fieldset disabled={busy} className="mt-4 space-y-3">
          <p className="text-sm">IMS stock {item.stock} · Retail Rs. {item.retailPrice}</p>
          {field('Website title','title')}
          {data.products.some(p=>p._id!==item._id&&((item.model&&p.model?.trim().toLowerCase()===item.model.trim().toLowerCase())||(form.title&&p.website?.title?.trim().toLowerCase()===form.title.trim().toLowerCase())))&&<p role="alert" className="text-amber-800">Another listing has the same model or title. Check the variant before publishing.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Main category<select className={input} value={group} onChange={e=>{select(e.target.value);patch({category:''})}}>{groups.map(g=><option key={g}>{g}</option>)}</select></label>
            <label>IMS subcategory<select required className={input} value={form.category} onChange={e=>patch({category:e.target.value})}><option value="">Choose…</option>{data.categories.filter(c=>(c.parentCategory||'Other')===group).map(c=><option key={c.name}>{c.name}</option>)}</select></label>
            <label>Website price {item.priceLocked?'(IMS calculated)':''}<input required className={input} type="number" min="0" step="0.01" readOnly={item.priceLocked} value={form.price} onChange={e=>patch({price:e.target.value})}/></label>
            <label>Status<select className={input} value={form.status} onChange={e=>patch({status:e.target.value})}><option value="draft">Draft</option><option value="published">Published</option><option value="hidden">Hidden</option></select></label>
          </div>
          <label className="block"><input type="checkbox" checked={form.featured} onChange={e=>patch({featured:e.target.checked})}/> Featured</label>
          <strong className="block">Website gallery</strong>
          <div className="flex flex-wrap gap-3">{[item.primary,...form.gallery].map((src,j)=>src&&<div key={j}>
            <img src={src} alt={j?'Gallery '+j:'IMS primary'} style={{width:96,height:96,objectFit:'contain'}}/>
            <label className="block text-sm"><input type="radio" name="cover" checked={form.cover===j-1} onChange={()=>patch({cover:j-1})}/> {j?'Cover':'Use IMS'}</label>
            {j>0&&<button className="text-sm text-red-700" type="button" onClick={()=>remove(j-1)}>Remove</button>}
          </div>)}</div>
          <label className="block text-sm">Add photos ({form.gallery.length}/5)<input className="block w-full" type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={e=>{add([...e.target.files]);e.target.value=''}}/></label>
          {field('Description','description',true)}{field('Specifications','specifications',true)}
          {field('Video URL','video')}{field('URL slug','slug')}{field('SEO title','metaTitle')}{field('Meta description','metaDescription',true)}
          <p className="text-sm">Category and price update IMS. Public visibility depends on the storefront's IMS setting.</p>
          <button className={button}>Save listing</button>
        </fieldset></form>}
        {error&&<p role="alert" className="sticky bottom-0 bg-red-50 p-3 text-red-800">{error}</p>}
      </div>
    </div>}
  </>
}
