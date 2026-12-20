"use client";
import {EmojiField} from "../../cabuci-emoji";
import {useRef,useState} from 'react';
import type {FormEvent} from 'react';
import {adminRequest} from './admin-client';
export default function AdminRegistration({onBack}:{onBack:()=>void}){
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');const lock=useRef(false);
 async function submit(e:FormEvent){e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{const d=await adminRequest('admin_register_request',{display_name:name.trim(),email:email.trim()});if(d.ok!==true)throw Error('Pengajuan belum berhasil.');setName('');setEmail('');setNotice('Permintaan diterima. Tunggu pemeriksaan Super Admin.');}catch(e){setError(e instanceof Error?e.message:'Pengajuan belum berhasil.');}finally{lock.current=false;setBusy(false);}}
 return <form onSubmit={submit}><h1 className="font-bold text-lg mb-2">Registrasi Admin</h1><p className="text-xs text-slate-500 mb-3">Akun hanya dapat diaktifkan oleh Super Admin. Pengajuan belum memberikan akses dashboard.</p>{notice&&<p role="status" className="bg-emerald-50 text-emerald-800 rounded p-2">{notice}</p>}{error&&<p role="alert" className="text-red-700">{error}</p>}<label>Nama lengkap<EmojiField label="Nama lengkap"><input required maxLength={80} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} disabled={busy}/></EmojiField></label><label>Email<input required maxLength={254} type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} disabled={busy}/></label><button disabled={busy}>{busy?'Memproses…':'Ajukan registrasi'}</button><button type="button" disabled={busy} onClick={onBack} className="mt-2">Kembali ke login</button></form>;
}
