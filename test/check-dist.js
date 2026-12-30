import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
const index=readFileSync('dist/index.html','utf8')
const paths=[...index.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1])
assert.ok(paths.length>=2)
for(const base of ['/','/open-roads/']){
 for(const path of paths){
  const url=new URL(path,'https://example.org'+base+'?seed=84&v=2')
  assert.ok(url.pathname.startsWith(base+'assets/'))
  assert.ok(statSync('dist/'+url.pathname.slice(base.length)).size>0)
  console.log(url.pathname)
 }
}
assert.ok(statSync('dist/THIRD-PARTY-NOTICES.txt').size>3000)
