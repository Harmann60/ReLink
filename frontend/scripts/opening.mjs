// Keep original bytes and captions in sync. The video is stored in four parts
// to fit the review uploader and served as one seekable, cacheable MP4.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const film = Buffer.concat(['00','01','02','03'].map(
  part => readFileSync(new URL('../film/ReLink_opening.mp4.part'+part, import.meta.url))))
if (createHash('sha256').update(film).digest('hex') !==
  '4e61bf105415b4b4261148273e4126766f68100b180757642fece52b6a1ab9c5') {
  throw new Error('Opening film is incomplete. Restore the four original parts in frontend/film.')
}
const folder = new URL('../public/', import.meta.url)
mkdirSync(folder, {recursive:true})
writeFileSync(new URL('ReLink_opening.mp4',folder), film)
