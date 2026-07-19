# QUADRANT

Field Instrument FI-118. Version 2.0.0. Licence GPL-3.0

Four sensing stations in one single-file web app, sharing one graduated arc:

| Station | Reads | Feeds |
|---|---|---|
| I. Tremor | Accelerometer vibration, FFT, peaks tagged against shaft, bearing, gear and belt forcing frequencies | TACHOGRAPH (FI-092) |
| II. Stroboscope | RPM by flashing the screen or the camera torch until motion freezes, plus slow-motion inspection | Tremor (hands over shaft speed) |
| III. Photometer | Illuminance, flicker frequency and percent flicker, correlated colour temperature and Duv | COLORIMETER (FI-085), CEM lighting work |
| IV. Dosimeter | Cumulative noise exposure over a work session, OSHA and NIOSH shaped | TACHOGRAPH (FI-092) |

Open `quadrant.html` by double-clicking it. No server, no build step, no network call, no third party library.

Version 2.0.0 delivers the whole post-review roadmap: trending and an airborne channel on Tremor, a camera tachometer on Stroboscope, a room grid on Photometer, octave bands on Dosimeter, and an optional PWA layer that stays out of the way unless you serve the file.

## The signature

Every station drives the same brass needle across the same graduated arc. Only the scale beneath it changes: ISO 10816 velocity zones on Tremor, a logarithmic flashes-per-minute scale on Stroboscope, a logarithmic lux scale on Photometer, and dB(A) with the OSHA action level and PEL banded on Dosimeter. One instrument face, four calibrations, the way a real quadrant carries a different graduation on each limb.

## Station notes

### I. Tremor

Strap the phone to the machine with its long edge along the shaft axis, enter the shaft speed and whatever bearing or gear geometry you know, and capture. The app computes:

- Band-limited overall velocity, mm/s RMS, with the ISO 10816-3 group 2 rigid-mounting zone
- A velocity or acceleration spectrum with forcing frequencies marked
- A peak table with each peak tagged against 1x, 2x, 3x, oil whirl, gear mesh, BPFO, BPFI, BSF, FTF, belt and 2x line frequency

Bearing frequencies are computed from the standard geometry:

```
BPFO = (Nb/2) * fr * (1 - (Bd/Pd) cos t)
BPFI = (Nb/2) * fr * (1 + (Bd/Pd) cos t)
BSF  = (Pd/2Bd) * fr * (1 - ((Bd/Pd) cos t)^2)
FTF  = (fr/2) * (1 - (Bd/Pd) cos t)
```

Anything above the Nyquist limit of the phone's motion sensor is listed as "above the phone" rather than silently plotted. The demo trace deliberately contains 120 Hz content so you can watch it alias.

Export writes a `tachograph.reading.v1` JSON record with the overall velocity, ISO zone, peak acceleration, shaft speed and the tagged peak list.

### II. Stroboscope

Set a rate, open the lamp, and adjust with coarse and fine steps until the pattern freezes. Arrow keys work inside the lamp: up and down for coarse, left and right for fine, Escape to close.

A frozen image at rate f also freezes at f/2, f/3 and every other integer division, so the first still image you find is usually a submultiple. Halve until the single frozen image breaks apart; the true speed is the highest rate showing exactly one image. The divide and multiply buttons exist for exactly this walk.

Slow motion: set an RPM offset and the pattern creeps at the offset rate. That is how you inspect a belt seam or a spindle face while the machine runs.

The RPM you land on hands directly to Tremor.

### III. Photometer

The phone camera is a relative light meter until you calibrate it. Stand at the task surface, face the fixture, read a known illuminance with a real meter, type it into the calibration field, and every subsequent reading is scaled to that.

Flicker is read from rolling shutter banding. The sensor scans rows over time, so a modulating source prints stripes across the frame. The app measures percent flicker and flicker index directly from the row luminance profile. Frequency needs one more step: point at a plain mains-driven lamp, press "Calibrate on a mains lamp", and the app derives the sensor row rate from the known modulation at twice mains frequency. After that, flicker frequencies are absolute.

Colour is correlated colour temperature by McCamy's cubic plus Duv from the CIE 1960 uv distance to the Planckian locus, with a swatch you can hand to Colorimeter.

Space targets cover corridor, general shop, bench, fine bench, office, studio and darkroom.

### IV. Dosimeter

Start a session and leave the phone in your pocket or clipped near your collar. The app runs the microphone through an A-weighting biquad network and integrates dose continuously.

- Dose percent, projected shift dose, 8 hour TWA, and time remaining at the current level
- Leq, Lmax, Lpeak, L10, L50, L90
- Clipping counter, because a phone microphone will hit the rails in a real shop
- Task marks laid onto the level history so you can see which operation ate the budget

Three criteria are selectable: OSHA PEL (90 dBA, 5 dB exchange, 90 dB threshold), OSHA action level (80 dB threshold), and NIOSH REL (85 dBA, 3 dB exchange).

## What version 2.0.0 added

### Tremor: trend

A single capture places a machine in an ISO zone. A row of captures at the same point shows which way it is travelling, which is the only version of this that lets you schedule work instead of react to it.

Analyse a trace, press **Save this capture to trend**, and the capture is condensed to 96 fixed frequency bins and stored. The panel then draws two things. The severity chart plots overall velocity per capture with the ISO zone bands behind it and a least-squares line through the points; where the slope is positive it reports roughly how many more captures until the zone C boundary. The waterfall stacks the condensed spectra as a heat map with the forcing frequencies marked, so a peak that grows shows up as a vertical stripe getting hotter rather than as a number you have to remember.

Captures persist in local storage, capped at 40, filtered by point. Both charts and the table export to CSV, and the trend rides along in the session export and import.

### Tremor: airborne channel

The motion sensor stops at roughly 30 Hz. Bearing defects live in the hundreds and thousands. There is no way to raise that ceiling, so this reaches the same information by a different route.

A rolling-element defect does not hum at its defect frequency. It rings the structure at a few kilohertz once per impact, and the useful signal is the *repetition rate* of those impacts. Envelope demodulation extracts it: band-pass the high-frequency region where the ring lives, take the magnitude of the analytic signal via a Hilbert transform, and FFT the resulting envelope. The impact rate appears at the bottom of the envelope spectrum, right where BPFO and BPFI sit, and the panel marks them against the geometry you already entered.

The microphone is the pickup, which means this hears the room and not the machine casing. The panel says so at the top and repeats it under the peak table. Use it to ask whether a repetition rate exists. Never use it to say how severe anything is.

Defaults: 2 kHz to 8 kHz band, 250 Hz envelope span, 8 averages, 32768-point blocks from a contiguous audio tap.

### Stroboscope: camera tachometer

The strobe only tells the truth if the operator knows the submultiple rule. This removes the requirement. Put reflective tape on the shaft, point the camera at it, and the brightness of a centre patch of frame rises once per revolution. The app resamples the frame timestamps onto a uniform grid, takes a spectrum, and reads the pulse rate off the dominant peak.

Marks per revolution is adjustable. Confidence is reported as the fraction of spectral energy sitting in that one peak, and colour-coded, because a low confidence number here is more useful than a precise wrong one. The panel states the speed ceiling for the frame rate you are actually getting, and notes that more marks lower that ceiling rather than raising it. Two buttons hand the result to the flash rate or to Tremor's shaft speed.

### Photometer: room grid

One reading at the bench says almost nothing about a room. Build a grid, walk it, capture a reading per cell. The map is bilinearly interpolated across the grid and drawn as a heat field with the measured values on their cells; tap a cell to select it.

Reported: average, minimum, maximum, min-to-average and min-to-max uniformity ratios, connected load density in watts per square foot, and delivered efficacy in lux per watt per square foot. The verdict text compares the average against the target for the selected space type and calls out poor uniformity, because an average can be perfect while the corner someone actually works in is half of it.

Works uncalibrated, in which case the ratios are meaningful and the absolute numbers are not, and it says so.

### Dosimeter: octave bands

Dose says how much. It does not say at what frequency, and that is the number needed to choose hearing protection. Turn band capture on and ten octave bands from 31.5 Hz to 16 kHz integrate alongside the dose for as long as the session runs, shown unweighted and A-weighted together.

Below that is a long-method protection estimate. Enter the attenuation your protector claims per band from its data sheet, and the panel computes the A-weighted level under protection, adds the customary seven decibel conservatism allowance for working from a field measurement rather than a laboratory fit, compares the result against the criterion of the selected standard, and names the band that survives the protector best. That last one is what to shop against.

### The PWA layer

Additive and inert by default. QUADRANT's first rule is that it opens from a file on disk with no server, and that has not changed: `PWA.eligible()` returns false for `file:`, nothing registers, and a self-test asserts it.

If you *do* serve the folder over http or https, the manifest, icon set and versioned service worker come alive: installable, standalone display, four station shortcuts on the app icon, cache-first fetch with a background revalidate, and an in-app reload banner when a newer version has been cached rather than a silent swap under your hands.

```
python3 -m http.server 8080     # from the folder holding quadrant.html
```

## Testing

Press "Self-test" in the masthead. Version 2.0.0 carries 47 assertions covering the FFT, the resampler, the peak picker, A-weighting against IEC 61672 reference points, bearing geometry identities, ISO zone boundaries, the full OSHA and NIOSH dose and TWA maths, Leq energy weighting, percentiles, flicker metrics on a planted signal, CCT of the sRGB white point, CSV escaping, import coercion, and the arc gauge mapping.

Version 2.0.0 adds 17 more: the inverse FFT round-trips a signal to within a billionth, envelope analysis recovers a 37 Hz modulation buried under a 3 kHz carrier and correctly reports nothing on an unmodulated one, trend condensing preserves the peak, the heat ramp clamps at both ends, bilinear interpolation is exact on a linear field and the uniformity ratios follow it, two equal levels sum to exactly three decibels more, the octave bands are spaced by a factor of two and per-band A-weighting matches the published curve, a 1 kHz tone lands in the 1 kHz band with more than 20 dB of margin over its neighbours, band capture stays silent while switched off, the tachometer maths recovers a planted pulse rate through jittered frame timestamps, the PWA layer refuses to register from a file, and every new control exists and is wired.

A headless harness (`harness.js`, jsdom) runs those 47 plus 61 DOM and integration checks: station switching, the demo trace end to end, strobe controls and the RPM handoff, all four modals, theme cycling, import rejection of malformed files, dose figures checked against hand calculations, and now trend save and removal, waterfall rendering, grid build and statistics and load density, octave attenuation fields and the protection summary, and the absence of any PWA banner when opened from disk. Both suites pass at v2.0.0.

```
npm install jsdom
node harness.js
```

## Known limitations

1. **Tremor is a low frequency instrument.** Browsers deliver motion events at roughly 60 Hz, so nothing above about 30 Hz is measurable. That covers imbalance, misalignment, looseness and belt faults on typical shop machinery. It does not cover bearing tones, which usually live in the hundreds or thousands of hertz. The app flags out-of-reach forcing frequencies rather than pretending.
2. **iOS requires a permission tap and a secure context for motion.** Opened from `file://` on iOS, Tremor will not get sensor data. The demo trace exercises the whole analysis path offline so the instrument is still useful for teaching and for checking the maths.
3. **Overall velocity is band limited.** ISO 10816 expects 10 Hz to 1000 Hz. QUADRANT integrates from 2 Hz to Nyquist. The zone letter is indicative, not a certified assessment.
4. **The stroboscope cannot exceed half the display refresh rate.** On a 60 Hz screen that is roughly 1800 RPM of clean flashing. Torch strobing is far slower, around 12 flashes per second, and only works where the browser exposes torch control at all (Chrome on Android, mostly).
5. **Never treat a frozen image as proof a machine has stopped.** Frozen and running look identical under a strobe. Lock out the drive.
6. **The photometer has no cosine corrector and no photopic filter.** It reads through the camera's own spectral response and its own processing. Calibrated against a reference meter it is a decent relative instrument for comparing points in a room. Uncalibrated it is a number that moves in the right direction.
7. **Auto exposure fights the illuminance reading.** The app asks for manual exposure and manual white balance where the browser supports those constraints. Many do not. Where exposure metadata is unavailable the reading is relative only and will drift as the camera hunts.
8. **Flicker frequency is only absolute after row-rate calibration**, and the calibration assumes the reference lamp modulates at twice mains frequency, which is true of incandescent, most fluorescent and many cheap LED drivers but not of a well-designed constant-current driver.
9. **CCT is a hint.** Residual camera processing lands directly in the number. Do not spec a fixture from it.
10. **The dosimeter microphone is uncalibrated, compressed, and clips early.** Set the offset against a real sound level meter before quoting a number. Even then this is not a compliance record and will not satisfy an OSHA sampling requirement. Its honest use is comparing today against last Tuesday.
11. **The dosimeter does not run with the screen off.** Browsers throttle or suspend background tabs. A full-shift measurement needs the app in the foreground with the screen kept awake.
12. **Local storage may be blocked** on `file://` in some browsers. The app degrades gracefully: readings live only for the session, and the debug log records the block.
13. **The airborne channel is airborne.** It listens through the microphone, so it hears the whole room, the compressor two bays over, and your own footsteps. A peak at BPFO says a repetition rate exists somewhere in earshot. It does not say the machine in front of you produced it, and it says nothing at all about severity. Structural severity still comes from the accelerometer, band-limited as that is.
14. **The camera tachometer is capped by frame rate.** With one mark per revolution at 30 frames per second the honest ceiling is roughly 900 RPM, at 60 frames per second roughly 1800. Above that it will read a fold-back with high confidence and be confidently wrong. Adding marks lowers the ceiling, it does not raise it. The panel states the live ceiling but cannot stop you ignoring it.
15. **Rolling-shutter and auto-exposure interact badly with the tachometer.** A camera hunting exposure adds its own slow modulation to the patch brightness. Lock exposure where the browser allows it, and treat a confidence below about 12 percent as no reading.
16. **The room grid inherits every photometer limitation.** Uncalibrated it produces ratios, not lux. Calibrated, the ratios are still better evidence than the absolute values, because the camera's response and the reference meter's may differ in ways that mostly cancel across a room but do not cancel against an absolute target.
17. **Octave levels sit on the same uncalibrated microphone as the dose.** A phone microphone rolls off badly at 31.5 Hz and is often bandwidth-limited well below 16 kHz, so the outer bands are the least trustworthy and the ones a protector attenuates least. The protection estimate is a shopping aid, not a fit test.
18. **The protection estimate is not an OSHA long-method computation.** It follows the same shape using field band levels rather than laboratory attenuation statistics, and adds a flat seven decibel allowance rather than deriving one from the protector's standard deviation. It is deliberately conservative and it is not a compliance record.
19. **The PWA layer needs a served folder.** Opened from disk it is entirely inert by design, which is the correct behaviour and not a fault. Serving it also means the whole folder matters, not just the one file, which is the only place QUADRANT departs from being a single artifact.

## Files

```
quadrant.html            the instrument, single file, opens from disk
harness.js               headless jsdom test harness
README.md                this file
blog-draft-quadrant.md   the v1.0.0 Gears of Resistance draft
blog-draft-quadrant-v2.md the v2.0.0 draft

manifest.webmanifest     PWA manifest, only used when served
sw.js                    service worker, only registered over http or https
icon.svg                 scalable app icon
icon-180.png             apple touch icon
icon-192.png             PWA icon
icon-512.png             PWA icon
icon-512-maskable.png    PWA maskable icon
```

Only `quadrant.html` is required. Everything below the blank line exists solely so the instrument can be installed to a phone home screen when you choose to serve it, and is ignored entirely when the file is opened from disk.

## Changelog

**2.0.0** Renumbered FI-116 to FI-118. Delivered the whole post-review roadmap: Tremor trending with waterfall and severity fit; Tremor airborne envelope channel; Stroboscope camera tachometer; Photometer room grid with uniformity and load density; Dosimeter octave bands with a long-method protection estimate; and an additive PWA layer with hash routing so the app icon shortcuts land on the right station. Self-tests 30 to 47, harness checks 33 to 61.

**1.0.0** Four stations, one arc.

## Still outstanding

Nothing from the roadmap. What remains is the part only hardware can settle:

- Bench the four stations against real sensors, particularly a machine with a known imbalance and a known bearing fault so the airborne channel can be judged against something true.
- Calibrate the photometer against a reference lux meter and the dosimeter against a real sound level meter, then re-run the room grid and octave panels with those offsets in place.
- Check the camera tachometer against a machine of known speed at both ends of the frame-rate ceiling, including deliberately above it, to see how loudly the confidence figure complains.

## Licence

GPL-3.0
