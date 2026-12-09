import { NextRequest, NextResponse } from 'next/server';
const endpoints = new Set(['tracks', 'genres', 'chart']);
export async function GET(request: NextRequest) {
 const params = new URLSearchParams(request.nextUrl.searchParams);
 const endpoint=(params.get('path') || '').replace(/\/$/,'');
 if(!endpoints.has(endpoint))return NextResponse.json({error:'Неизвестный раздел каталога'},{status:400});
 params.delete('path');
 try {
  const response=await fetch(`https://muzvizor.com/api/v1/${endpoint}/?${params}`,{headers:{Accept:'application/json',...(process.env.MUZVIZOR_TOKEN?{Authorization:`Token ${process.env.MUZVIZOR_TOKEN}`}:{})},cache:'no-store',signal:AbortSignal.timeout(20000)});
  if(!response.ok)return NextResponse.json({error:'Источник временно недоступен',status:response.status},{status:response.status});
  return NextResponse.json(await response.json());
 }catch{return NextResponse.json({error:'Не удалось связаться с источником музыки'},{status:502});}
}
