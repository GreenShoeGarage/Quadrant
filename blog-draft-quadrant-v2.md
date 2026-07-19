# The ceiling you cannot raise

*QUADRANT, version 2.0.0. Field Instrument FI-118.*

The first version of QUADRANT ended with a list of things it could not do, and one of them bothered me more than the rest.

The accelerometer in a phone reports at about sixty times a second. That gives you thirty hertz of usable bandwidth and not one hertz more. Thirty hertz is genuinely enough for the faults that put machines on a maintenance list in a small shop: imbalance, misalignment, looseness, a belt going off. Those all live at one, two and three times shaft speed, and on a 1750 RPM motor that is twenty-nine hertz and change at the top.

But bearings do not live there. A rolling element defect shows up in the hundreds or thousands of hertz, and no amount of clever code moves a sample rate you do not control. I wrote that limitation into the README honestly, put the app down, and it kept nagging.

The answer, when I stopped trying to raise the ceiling, was to go around it.

## Going around

A bearing with a spall on the outer race does not produce a tone at its defect frequency. It produces an impact, once per pass, and the impact rings the structure at whatever frequency the structure likes, usually a few kilohertz. The defect frequency is not the ringing. It is the *rate at which the ringing happens*.

So: band-pass the region where the ring lives. Take the magnitude of the analytic signal, which is the envelope of that ringing, the shape it traces as it comes and goes. Then take the spectrum of the envelope. The impact rate falls out at the bottom, in the low hundreds of hertz, exactly where the bearing geometry says it should be, and exactly where a sampling ceiling of thirty hertz cannot follow it either.

Except now I am not asking the accelerometer. I am asking the microphone, which samples at forty-eight thousand hertz and hears everything.

That is the trade, and it is a real one. The microphone hears the room. It hears the compressor two bays over, the fan, and your boots on the concrete. It is airborne sound, not structural vibration, and a peak at the outer-race frequency means a repetition rate exists somewhere within earshot. It does not mean *this machine*, and it says nothing whatsoever about how bad the thing is.

The app says all of that in a box at the top of the panel, and again underneath the peak table. I would rather ship a caveat twice than ship a number that flatters itself. The right use for this channel is a yes-or-no question: is there a repetition rate at the frequency the geometry predicts? Severity still comes from the accelerometer, band-limited as it is.

## The slope is the whole point

The second thing that nagged was subtler. Version 1.0.0 would tell you a machine was in ISO zone B. That is a true fact and a nearly useless one.

Zone B on Tuesday and zone B six months later is a machine you can forget about. Zone B, then a bit more, then a bit more again, is a machine that is going to pick its own moment, and it will not be a convenient one. The number matters much less than the direction.

So captures now stack. Save one at a named point, save another next month at the same point, and the panel draws two things: a severity line with the ISO zone bands behind it and a straight fit through the points, and a waterfall where each saved spectrum is a row of a heat map. A peak that is growing shows up as a vertical stripe getting hotter, which your eye catches immediately and a column of numbers never does.

Where the fit slopes upward the app says roughly how many more captures until the zone C boundary. It is a crude extrapolation and I have labelled it as one, but crude and stated beats precise and absent. That estimate is the entire reason to own a vibration instrument rather than a vibration reading.

## Getting rid of a rule

The stroboscope always had a problem I did not like: it works perfectly, and only if the operator knows the submultiple rule. Flash at half the true speed and the image freezes just as convincingly as at the true speed. The app walked you down the divisions to check, which is correct practice, and which absolutely nobody does at half past four on a Friday.

The camera does not have this problem. Put a strip of reflective tape on the shaft, point the phone at it, and the brightness of a small patch of the frame goes up once per revolution. Resample the frame timestamps onto a uniform grid, spectrum, read the peak. One pulse per rev, no ambiguity, no rule to remember.

It has its own ceiling, of course, because everything does. At sixty frames per second you get about eighteen hundred RPM before it starts folding back, and adding marks to the shaft lowers that ceiling rather than raising it, which is the opposite of what people assume. So the panel prints the live ceiling for the frame rate you are actually getting, and reports confidence as the share of spectral energy sitting in that one peak, colour-coded, because a low confidence figure is worth much more than a precise wrong answer.

Then a button hands the result straight to the flash rate, so you can go and freeze the belt seam and actually look at it, which was always the point of the strobe.

## Two rooms, same average

The photometer got the change I had been circling since I first sketched it, and it is the most boringly professional feature in the release.

One reading at a bench tells you almost nothing. Two rooms can hold precisely the same average illuminance and be completely different places to work in, because the average says nothing about where the light is. So: build a grid, walk the room, capture a reading per cell. The map interpolates between the cells and draws the field as a heat map, and the panel reports the ratios that matter, minimum to average and minimum to maximum.

Somebody works in the dim corner. The average never mentions them.

There is also a connected load entry, because half of what a certified energy manager does with a lux meter is establish that a space is over-lit and burning watts to be so. Watts per square foot next to lux per watt per square foot is the whole argument on one line.

## What frequency was it

The dosimeter could tell you how much noise you had taken. It could not tell you what kind, and that is the number you need to choose protection.

Ten octave bands from 31.5 hertz to 16 kilohertz now integrate alongside the dose, unweighted and A-weighted together. Under that is a long-method protection estimate: type in the per-band attenuation your muffs claim, and the panel computes the A-weighted level underneath them, adds the customary seven decibel allowance for working from a field measurement rather than a laboratory fit, checks it against the criterion of whichever standard you selected, and names the band that survives the protector best.

That last line is the useful one. A protector rated for twenty-five decibels can be giving you eight in the band that is actually hurting you, and until you have the bands in front of you there is no way to know which product to go and read the datasheet for.

## The layer that does nothing

Last, the PWA layer, which is mostly an exercise in restraint.

QUADRANT's first rule has always been that it opens by double-clicking a file, forever, with no server and no build step. Installing it to a phone home screen requires exactly the opposite: a manifest, a service worker, a served origin.

The resolution is that the whole layer checks its protocol and switches itself off. From `file:` nothing registers, nothing caches, no banner appears, and there is a self-test that asserts this and fails the build if it is ever untrue. Serve the folder on purpose and you get an installable instrument with four station shortcuts on the icon, a versioned cache, and a reload banner when a newer version has landed rather than a silent swap under your hands mid-measurement.

You do not have to want any of that. If you never serve it, the file behaves exactly as it did before, which was the requirement.

## Where it stands

Forty-seven self-tests in the app, sixty-one more in the headless harness, all passing. One file, one hundred and eighty kilobytes, no dependencies, and a handful of optional assets that exist only for the install path.

What is left is not code. It is a bench: a machine with a known imbalance and a known bearing fault, a reference lux meter, a real sound level meter, and an afternoon of finding out which parts of this were honest. That part cannot be written, only measured, and every number in here is provisional until it has been.

The instrument now says what it does not know, in seven more places than it used to. That is not a feature list, but it is the thing I am most pleased with.

Make. Hack. Learn. Share. Repeat.
