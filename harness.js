const fs = require('fs');
const { JSDOM } = require('jsdom');
const html = fs.readFileSync('quadrant.html','utf8');

const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'file:///quadrant.html',
  beforeParse(win){
    win.HTMLCanvasElement.prototype.getContext = function(){
      return { drawImage(){}, getImageData(w,h){ return {data:new Uint8ClampedArray(320*240*4), width:320, height:240}; } };
    };
    win.HTMLMediaElement.prototype.play = function(){ return Promise.resolve(); };
    win.alert = m => console.log('[alert]', m);
    win.URL.createObjectURL = () => 'blob:test';
    win.URL.revokeObjectURL = () => {};
    win.confirm = () => true;
  }
});
const win = dom.window;
const errs = [];
win.addEventListener('error', e => errs.push(String(e.message)));
win.onerror = (m) => { errs.push(String(m)); };

setTimeout(()=>{
  const Q = win.QUADRANT;
  if(!Q){ console.log('FATAL: QUADRANT did not boot'); console.log(errs.join('\n')); process.exit(1); }
  const res = Q.SelfTest.run();
  res.results.forEach(r => { if(!r.ok) console.log('  FAIL  ' + r.name + '  --  ' + r.why); });
  console.log('\nSELF-TEST: ' + res.pass + '/' + res.total);

  // DOM smoke checks
  const d = win.document;
  let dom_pass = 0, dom_fail = [];
  const check = (name, cond) => { if(cond) dom_pass++; else dom_fail.push(name); };
  check('four station panels rendered', d.querySelectorAll('section.station').length === 4);
  check('one station active', d.querySelectorAll('section.station.active').length === 1);
  check('four arcs drawn', ['arcTremor','arcStrobe','arcPhoto','arcDose'].every(id=>d.getElementById(id).querySelector('.needle')));
  check('theme attribute set', !!d.documentElement.getAttribute('data-theme'));
  check('version in footer', d.getElementById('verFoot').textContent === Q.VERSION);
  check('no inline event handlers', d.querySelectorAll('[onclick],[onload],[onerror]').length === 0);
  check('all buttons have accessible text', Array.from(d.querySelectorAll('button')).every(b => (b.textContent||'').trim() || b.getAttribute('aria-label')));
  check('space select populated', d.getElementById('phSpace').options.length === Q.Photometer.SPACES.length);
  check('forcing table rendered', d.getElementById('trForcing').querySelector('table'));

  // demo trace end to end
  d.getElementById('trDemo').click();
  const r = Q.Tremor.result;
  check('demo trace analysed', !!r && r.overall > 0);
  check('demo spectrum drawn', d.getElementById('trChart').querySelectorAll('path').length > 0);
  check('demo peaks tagged', d.getElementById('trPeaksWrap').querySelector('table'));
  const tagged = (r.tagged||[]).filter(p=>p.tag==='1x shaft');
  check('demo 1x tagged against 870 rpm', tagged.length === 1);
  check('demo zone reported', d.getElementById('trZone').textContent.indexOf('Zone') === 0);

  // station switching
  d.getElementById('tab-dose').click();
  check('switched to dosimeter', d.getElementById('st-dose').classList.contains('active'));
  check('tremor now hidden', !d.getElementById('st-tremor').classList.contains('active'));
  d.getElementById('tab-tremor').click();

  // strobe controls
  d.getElementById('sbDouble').click();
  check('double button doubles rate', Math.abs(parseFloat(d.getElementById('sbRpmIn').value) - 3500) < 0.01);
  d.getElementById('sbHalf').click();
  check('half returns to 1750', Math.abs(parseFloat(d.getElementById('sbRpmIn').value) - 1750) < 0.01);
  d.getElementById('sbLabel').value = 'test spindle';
  d.getElementById('sbLogBtn').click();
  check('strobe reading logged', Q.Strobe.readings.length === 1);
  check('strobe log table rendered', d.getElementById('sbLogWrap').querySelector('table'));
  d.getElementById('sbToTremor').click();
  check('rpm handed to tremor', parseFloat(d.getElementById('trRpm').value) === 1750);

  // modals
  d.getElementById('btnAbout').click();
  check('about opens', d.getElementById('modal').classList.contains('on'));
  check('about names the version', d.getElementById('modalBody').textContent.indexOf(Q.VERSION) > -1);
  d.getElementById('modalClose').click();
  check('modal closes', !d.getElementById('modal').classList.contains('on'));
  d.getElementById('btnTest').click();
  check('self-test panel renders rows', d.getElementById('modalBody').querySelectorAll('tr').length > 20);
  d.getElementById('modalClose').click();
  d.getElementById('btnLog').click();
  check('log panel renders', !!d.getElementById('modalBody').querySelector('pre'));
  d.getElementById('modalClose').click();

  // themes
  ['day','contrast','night'].forEach(t=>{ d.getElementById('btnTheme').click(); });
  check('theme cycles back to night', d.documentElement.getAttribute('data-theme') === 'night');

  // import validation
  check('import rejects junk', Q.importAll('not json').ok === false);
  check('import rejects wrong schema', Q.importAll('{"schema":"other"}').ok === false);
  check('import accepts a good file', Q.importAll(JSON.stringify({schema:'quadrant.session.v1', strobeReadings:[{when:'x',label:'y',rpm:'900'}]})).ok === true);

  // dose maths against hand figures
  const S = Q.Dose.STANDARDS;
  check('4 h at 95 dBA is 100 percent OSHA dose', Math.abs(Q.Dose.percent([{L:95,seconds:4*3600}], S.osha_pel) - 100) < 1e-6);
  check('8 h at 85 dBA is 100 percent NIOSH dose', Math.abs(Q.Dose.percent([{L:85,seconds:8*3600}], S.niosh) - 100) < 1e-6);
  check('action level counts 85 dBA that PEL ignores', Q.Dose.percent([{L:85,seconds:3600}], S.osha_al) > 0 && Q.Dose.percent([{L:85,seconds:3600}], S.osha_pel) === 0);

  // ---- v2 features ----
  d.getElementById('trDemo').click();
  d.getElementById('tnSave').click();
  check('trend saves a capture', Q.Trend.captures.length === 1);
  check('trend point selector populated', d.getElementById('tnPoint').options.length === 2);
  check('trend table rendered', d.getElementById('tnTableWrap').querySelector('table'));
  d.getElementById('tnSave').click();
  d.getElementById('tnSave').click();
  check('trend accumulates captures', Q.Trend.captures.length === 3);
  check('severity chart drawn', d.getElementById('tnTrendChart').querySelectorAll('circle').length === 3);
  check('waterfall drawn', d.getElementById('tnFallChart').querySelectorAll('rect').length > 100);
  check('trend reports a slope', /Slope/.test(d.getElementById('tnStatus').textContent));
  d.getElementById('tnScale').value = 'lin';
  d.getElementById('tnScale').dispatchEvent(new win.Event('change'));
  check('waterfall redraws on scale change', d.getElementById('tnFallChart').querySelectorAll('rect').length > 100);
  const before = Q.Trend.captures.length;
  d.getElementById('tnTableWrap').querySelector('button').click();
  check('a capture can be removed', Q.Trend.captures.length === before - 1);

  check('airborne chart starts empty', /Nothing captured/.test(d.getElementById('abChart').textContent));
  check('airborne stop is disabled before listening', d.getElementById('abStop').disabled);

  check('tacho trace starts empty', /marked shaft/.test(d.getElementById('tcTrace').textContent));
  check('tacho handoff buttons start disabled', d.getElementById('tcToStrobe').disabled && d.getElementById('tcToTremor').disabled);
  d.getElementById('tcMarks').value = '2';
  d.getElementById('tcMarks').dispatchEvent(new win.Event('input'));
  check('tacho survives a marks change with no camera', d.getElementById('tcRpm').textContent === '--');

  d.getElementById('rgCols').value = '4'; d.getElementById('rgRows').value = '3';
  d.getElementById('rgBuild').click();
  check('room grid builds 12 cells', Q.RoomGrid.cells.length === 12);
  check('room grid markers drawn', d.getElementById('rgMap').querySelectorAll('circle').length === 12);
  d.getElementById('rgCapture').click();
  check('capture without a camera explains itself', /photometer camera/i.test(d.getElementById('rgStatus').textContent));
  Q.RoomGrid.cells.forEach((c,i)=>{ c.lux = 200 + i*10; c.rel = 1; c.when = 'test'; });
  Q.RoomGrid.paint();
  const rgst = Q.RoomGrid.stats();
  check('room grid statistics computed', rgst && rgst.n === 12 && rgst.min === 200 && rgst.max === 310);
  check('uniformity shown in the UI', d.getElementById('rgU0').textContent !== '--');
  d.getElementById('rgWatts').value = '1200';
  d.getElementById('rgWatts').dispatchEvent(new win.Event('input'));
  check('load density computed', parseFloat(d.getElementById('rgLpd').textContent) > 2.7);
  check('grid verdict written', d.getElementById('rgVerdict').textContent.length > 40);

  check('octave attenuation fields rendered', d.getElementById('ocProtWrap').querySelectorAll('input').length === 10);
  d.getElementById('ocToggle').click();
  check('octave capture toggles on', d.getElementById('ocToggle').getAttribute('aria-pressed') === 'true');
  const tone = new Float64Array(8192);
  for(let i=0;i<tone.length;i++) tone[i] = 0.2*Math.sin(2*Math.PI*500*i/48000) + 0.2*Math.sin(2*Math.PI*4000*i/48000);
  Q.Octaves.setCapture(true);
  Q.Octaves.feed(tone, 48000, 2);
  Q.Octaves.setCapture(false);
  const ocs = Q.Octaves.summary();
  check('octave summary produced', !!ocs && isFinite(ocs.unprot));
  check('protection reduces the level', ocs.reduction > 5);
  check('protected level includes the allowance', ocs.prot > ocs.unprot - 40);
  Q.Octaves.reset();
  d.getElementById('ocToggle').click();

  check('no PWA banner when opened from a file', !d.getElementById('pwaUpdate'));
  check('import accepts a trend payload', Q.importAll(JSON.stringify({schema:'quadrant.session.v1',
    trendCaps:[{when:'x',machine:'m',point:'p',rpm:'900',fs:60,overall:'2.2',zone:'B',bins:[1,2,3]}]})).ok === true);

  console.log('DOM/INTEGRATION: ' + dom_pass + '/' + (dom_pass + dom_fail.length));
  dom_fail.forEach(f => console.log('  FAIL  ' + f));
  if(errs.length){ console.log('\nRUNTIME ERRORS:'); errs.forEach(e=>console.log('  '+e)); }
  process.exit((res.pass === res.total && !dom_fail.length && !errs.length) ? 0 : 1);
}, 900);
