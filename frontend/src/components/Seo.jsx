import React,{useEffect,useState} from 'react'
import {Helmet} from 'react-helmet-async'
import {Link} from 'react-router-dom'
import {trailSchema,json} from '../../seo'
import {BASE_URL} from '../config/baseURL'
export function Breadcrumbs({items}){
 const crumbs=[['Home','/'],...items.filter(([name,path])=>name&&path&&!path.includes('undefined'))]
 return <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl py-3 text-sm text-gray-600">
 <Helmet><script type="application/ld+json">{json(trailSchema(crumbs))}</script></Helmet>
 {crumbs.map(([name,path],i)=><React.Fragment key={path}>{i>0?' › ':''}{i===crumbs.length-1?<span aria-current="page">{name}</span>:<Link to={path} className="underline">{name}</Link>}</React.Fragment>)}</nav>
}
export function useCopy(){
 const [rows,set]=useState([])
 useEffect(()=>{fetch(BASE_URL+'/seo/categories').then(r=>r.json()).then(set).catch(()=>{})},[])
 return rows.find(r=>r.path===location.pathname.replace(/\/+$/,''))||{}
}
export function Copy({body,products}){
 if(!body)return null
 return <section className="mx-auto max-w-5xl p-4"><p className="whitespace-pre-line">{body}</p>
 {products.slice(0,3).map(p=><Link key={p.slug} className="mr-4 underline" to={'/product/'+p.slug}>{p.title}</Link>)}
 {[...new Map(products.filter(p=>p.brand?.slug).map(p=>[p.brand.slug,p.brand.name]))].slice(0,3).map(([slug,name])=><Link key={slug} className="mr-4 underline" to={'/brand/'+slug}>{name}</Link>)}</section>
}
export function CategoryEditor(){
 const [rows,set]=useState([]),[item,choose]=useState(null),[status,note]=useState('')
 const endpoint=BASE_URL+'/seo/categories'
 async function save(){
  try{
   const r=await fetch(endpoint,{method:'PUT',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})
   if(!r.ok)throw Error()
   set(rows.map(x=>x.path===item.path?item:x));note('Saved')
  }catch{note('Could not save. Check your session and try again.')}
 }
 return <details className="bg-white p-4 my-3" onToggle={e=>{if(e.currentTarget.open&&!rows.length)fetch(endpoint).then(r=>r.json()).then(set).catch(()=>note('Could not load categories'))}}>
 <summary>Category and subcategory SEO</summary>
 <select className="border my-2 w-full" value={item?.path||''} onChange={e=>{note('');choose({title:'',description:'',body:'',...rows.find(x=>x.path===e.target.value)})}}>
 <option disabled value="">Select category</option>{rows.map(r=><option value={r.path} key={r.path}>{r.name}</option>)}</select>
 {item&&<>{[['title','SEO title',180],['description','Meta description',500],['body','Category introduction (150–300 words)',6000]].map(([k,label,max])=><label key={k}>{label}<textarea className="block w-full border mb-3 p-2" rows={k==='body'?8:2} maxLength={max} value={item[k]} onChange={e=>{choose({...item,[k]:e.target.value});note('')}}/></label>)}<button className="bg-black text-white px-3 py-2" type="button" onClick={save}>Save SEO</button></>} {status}</details>
}
