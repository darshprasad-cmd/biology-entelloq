/* Historical reconstruction for immutable boundary checks only. Production
 * must omit exactly these two retired entries; every other byte stays frozen. */
const assert=require('node:assert/strict');
const {entries,copyChanges}=require('../fixtures/retired-product-switcher.json');
module.exports=function restoreRetiredSwitcher(text){
 for(const {line,anchor}of entries){
  assert.equal(text.includes(line),false,'Retired product must stay removed');
  assert.equal(text.split(anchor).length,2,'Expected one unchanged insertion boundary');
  text=text.replace(anchor,line+anchor);
 }
 for(const {original,current}of copyChanges){
  assert.equal(text.includes(original),false,'Retired founder copy must stay removed');
  assert.equal(text.split(current).length,2,'Expected one founder description');
  text=text.replace(current,original);
 }
 return text;
};
