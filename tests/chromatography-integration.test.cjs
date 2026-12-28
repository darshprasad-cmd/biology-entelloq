'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
// Combined-release preservation baseline: product runtime 8a765df, before PR53.
// Three reviewed differences from released 8062791 are intentional: the Science
// flag prelude, guest entry and the 33f6f3c packaged navigation ownership fix.
// December 22: hosted asset delivery, bounded retry and launch metadata are
// reviewed runtime/build changes. CBSE sources and ordering remain unchanged.
// Exact hashes guard the new delivery baseline; independent delivery tests cover
// lazy loading, timeout/retry and unchanged offline bytes.
// Finder revision changes catalogue search only. The packaged browser suite checks the visible cues and filter.
test('chromatography has exactly two additive guide slots against the finder baseline',()=>{
  let source=read('src/cbse/practicals-ui.js');
  for(const name of ['CUE','MOUNT']){
    const pattern=new RegExp('      // BEGIN CBSE CHROMATOGRAPHY '+name+'\\n[\\s\\S]*?      // END CBSE CHROMATOGRAPHY '+name+'\\n','g');
    assert.equal([...source.matchAll(pattern)].length,1);source=source.replace(pattern,'');
  }
  assert.equal(hash(source),'96aa2c0508d9c855e0d67dbd1e3a52090c98406f8ea78085d5adb72057b4f502');
});
test('reviewed delivery builder retains the exact CBSE module order',()=>{
  let source=read('scripts/build-single-file.py');
  for(const slot of [', "chromatography-ui.css"','"chromatography-model.js", "chromatography-ui.js", ']){
    assert.equal(source.split(slot).length,2);source=source.replace(slot,'');
  }
  assert.equal(hash(source),'20b10136f6eb285ad294f346bc78cb137e0504b5b92a0b08780643ae3451bb7b');
});
// Mobile layout revision covers the guest shortcut, phone spacing and public search text.
test('questionnaire, guide content, host and shell stay at the reviewed integration baseline',()=>{
  for(const [file,expected] of Object.entries({
    'src/cbse/entry.js':'c4cbeffbab76719ed0e6352b17e5bed26d2a26b1cddbcdde23444f8cd15046ff',
    'src/cbse/entry.css':'e39009230558e7c6c6a32156aff9e8c0b3c86faf1157853298bea6c4f2bf9814',
    'src/cbse/practicals-data.js':'c358761bd05d9a69258ac826cc96526b7a615c38dbea7f26fd632f11943fb5ad',
    'src/single-file/host.js':'c8a65098aa626aa56eaa750b44372d23d5ba30777b868447845b1c585c9cb5ad',
    'src/single-file/shell.html':'fe81b44f938e33c37f5c6099012a1064dd4e5838846f7960c52fc4b0c48b121c'
  }))assert.equal(hash(read(file)),expected,file);
});
