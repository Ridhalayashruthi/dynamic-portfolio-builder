import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBackup, readBackup, reviewPortfolio, privateVariant } from '../src/launchCheck.js';
import { samplePortfolio, cleanPortfolio, blankPortfolio } from '../src/portfolio.js';
import { createShareUrl, readShareHash } from '../src/sharePortfolio.js';

test('editable backup round trips draft with Unicode and photo without touching original', () => {
  const draft = {...samplePortfolio, name:'மாயா Raman', profileImage:'data:image/png;base64,AAAA', theme:'studio'};
  assert.deepEqual(readBackup(makeBackup(draft)), cleanPortfolio(draft));
  assert.equal(draft.name, 'மாயா Raman');
});
test('backup rejects arbitrary JSON, missing or oversize fields',()=>{
  assert.throws(()=>readBackup('{}'));
  assert.throws(()=>readBackup(JSON.stringify({format:'portfolio-builder-draft',version:1,data:{name:'Test'}})));
  assert.throws(()=>readBackup(makeBackup(samplePortfolio).replace('"version": 1','"version": 2')));
  assert.throws(()=>readBackup('a'.repeat(3000001)));
});
test('review distinguishes required fields from optional suggestions',()=>{
  const checks=reviewPortfolio(blankPortfolio);
  assert.equal(checks.filter(c=>c.status==='required').length,1);
  assert.equal(checks.find(c=>c.title==='Work examples').status,'suggestion');
  const withInvalid=reviewPortfolio({...samplePortfolio, website:'javascript:alert(1)'});
  assert.equal(withInvalid.find(c=>c.title.includes('links')).status,'required');
});
test('privacy variant redacts only requested fields without mutating draft',async()=>{
  const draft={...samplePortfolio, profileImage:'data:image/png;base64,AAAA'};
  const result=privateVariant(draft,{includeEmail:false,includeLocation:false,includePhoto:false});
  assert.deepEqual([result.email,result.location,result.profileImage],['','','']);
  assert.equal(draft.email,samplePortfolio.email);
  const decoded=await readShareHash(new URL(createShareUrl(draft,'https://example.com',{includeEmail:false,includeLocation:false,includePhoto:false})).hash);
  assert.deepEqual([decoded.email,decoded.location,decoded.profileImage],['','','']);
  assert.equal(decoded.name,draft.name);
});
