import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { ClipPath, Defs, Path, Rect } from 'react-native-svg';

const navy = '#075483';
const turquoise = '#09bfb8';
const duration = 6500;

const outline = 'M330 462 C218 488 139 581 140 688 C137 821 238 925 369 927 C500 929 605 830 607 696 C610 581 532 489 416 462 C519 492 588 580 587 688 C587 798 496 884 374 886 C253 885 159 802 158 690 C157 584 226 491 330 462 Z';
const leftArc = 'M297 489 L297 523 C228 558 190 613 190 684 C189 752 218 809 280 846 C208 813 174 750 174 681 C174 598 222 523 297 489 Z';
const rightArc = 'M446 489 C524 524 571 599 570 681 C570 752 534 814 465 846 C525 809 554 749 553 683 C553 612 514 558 446 523 Z';
const tealMark = 'M273 604 C289 586 309 574 330 570 C316 583 303 600 299 617 C292 640 319 622 329 615 C352 600 369 592 389 581 C371 621 349 671 349 717 C348 743 360 762 391 770 C365 774 344 757 332 737 C319 716 320 676 328 643 C308 650 286 646 282 631 C279 624 280 612 282 601 Z';
const upperMark = 'M309 620 C325 579 361 552 396 547 C432 541 466 560 470 590 C474 612 462 633 439 640 C453 621 453 605 443 591 C431 573 409 568 391 573 C357 579 330 593 309 620 Z';
const lowerMark = 'M423 620 C366 630 300 651 269 702 C237 755 260 807 311 827 C370 851 457 831 490 792 C523 752 518 706 495 678 C476 656 444 645 415 653 C390 660 373 678 368 698 C363 712 371 724 382 725 C392 726 403 719 412 707 C419 697 432 692 445 693 C471 694 483 717 478 740 C471 779 436 807 386 809 C332 814 289 794 282 763 C271 714 321 661 369 642 C388 634 407 627 423 620 Z';
const cross = 'M363 469 H381 V487 H399 V505 H381 V524 H363 V505 H345 V487 H363 Z';

function progress(time, start, end) {
  return Math.max(0, Math.min(1, (time - start) / (end - start)));
}
function smooth(value) {
  return value * value * (3 - 2 * value);
}
function sector(value, counterclockwise = false) {
  const radius = 350;
  const angle = Math.max(0.001, Math.min(0.9999, value)) * Math.PI * 2;
  const direction = counterclockwise ? -1 : 1;
  return `M373 691 L373 341 A350 350 0 ${value > 0.5 ? 1 : 0} ${counterclockwise ? 0 : 1} ${373 + direction * radius * Math.sin(angle)} ${691 - radius * Math.cos(angle)} Z`;
}

export function Emblem({ time = duration, size }) {
  const outlineProgress = smooth(progress(time, 0, 640));
  const leftProgress = smooth(progress(time, 640, 1050));
  const rightProgress = smooth(progress(time, 1050, 1460));
  const tealProgress = smooth(progress(time, 1460, 1740));
  const upperProgress = smooth(progress(time, 1740, 2020));
  const lowerProgress = smooth(progress(time, 2020, 2390));
  const crossProgress = smooth(progress(time, 2390, 2600));

  return <Svg width={size} height={size} viewBox="132 453 484 484" accessible={false}>
    <Defs>
      <ClipPath id="outlineSweep"><Path d={sector(outlineProgress)} /></ClipPath>
      <ClipPath id="leftSweep"><Path d={sector(leftProgress * 0.53, true)} /></ClipPath>
      <ClipPath id="rightSweep"><Path d={sector(rightProgress * 0.53)} /></ClipPath>
      <ClipPath id="tealWipe"><Rect x="270" y="566" width="125" height={211 * tealProgress} /></ClipPath>
      <ClipPath id="upperWipe"><Rect x="305" y="539" width="171" height={107 * upperProgress} /></ClipPath>
      <ClipPath id="lowerWipe"><Rect x="233" y="617" width="291" height={238 * lowerProgress} /></ClipPath>
    </Defs>
    <Path d={outline} fill={navy} opacity={outlineProgress > 0 ? 1 : 0}
      clipPath={outlineProgress < 1 ? 'url(#outlineSweep)' : undefined} />
    <Path d={leftArc} fill={turquoise} opacity={leftProgress > 0 ? 1 : 0}
      clipPath={leftProgress < 1 ? 'url(#leftSweep)' : undefined} />
    <Path d={rightArc} fill={turquoise} opacity={rightProgress > 0 ? 1 : 0}
      clipPath={rightProgress < 1 ? 'url(#rightSweep)' : undefined} />
    <Path d={tealMark} fill={turquoise} clipPath="url(#tealWipe)" />
    <Path d={upperMark} fill={navy} clipPath="url(#upperWipe)" />
    <Path d={lowerMark} fill={navy} clipPath="url(#lowerWipe)" />
    <Path d={cross} fill={turquoise} opacity={crossProgress} originX={372} originY={496} scale={0.65 + crossProgress * 0.35} />
  </Svg>;
}

export default function Intro({ onFinish, standalone = false }) {
  const { width, height, fontScale } = useWindowDimensions();
  const [time, setTime] = useState(0);
  const [play, setPlay] = useState(0);

  useEffect(() => {
    let frame;
    let active = true;
    const start = performance.now();
    function tick(now) {
      if (!active) return;
      const elapsed = Math.min(duration, Math.max(0, now - start));
      setTime(elapsed);
      if (elapsed < duration) {
        frame = requestAnimationFrame(tick);
      } else if (!standalone) {
        onFinish();
      }
    }

    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active) return;
      const reducedOnWeb = Platform.OS === 'web' && globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced || reducedOnWeb) {
        setTime(duration);
        if (!standalone) onFinish();
      } else {
        frame = requestAnimationFrame(tick);
      }
    });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, [onFinish, play, standalone]);

  const slide = smooth(progress(time, 2700, 4100));
  const title = smooth(progress(time, 3430, 4400));
  const subtitle = smooth(progress(time, 4350, 5420));
  const compact = width < 440;
  const scale = Math.max(0.45, Math.min(1, width / 380, height / 340));
  const size = (compact ? 158 : 202) * scale;
  const endSize = (compact ? 100 : 126) * scale;
  const shift = (compact ? 103 : 139) * scale;
  const currentSize = size + (endSize - size) * slide;
  const left = width / 2 - currentSize / 2 - shift * slide;
  const textLeft = width / 2 - shift + endSize / 2 + 15 * scale;
  const fade = standalone ? 1 : 1 - smooth(progress(time, 6150, duration));
  const fontLimit = Math.min(fontScale, 1.2);

  return <View style={[styles.screen, { opacity: fade }]}>
    <View accessibilityRole="image" accessibilityLabel="Эмблема MyDoc" style={{ position: 'absolute', left, top: '50%', marginTop: -currentSize / 2 }}>
      <Emblem time={time} size={currentSize} />
    </View>
    <View accessibilityElementsHidden={subtitle === 0} importantForAccessibility={subtitle === 0 ? 'no-hide-descendants' : 'auto'}
      aria-hidden={subtitle === 0} style={[styles.wordmark, { left: textLeft, width: width - textLeft - 10 }]}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={[styles.title, {
        fontSize: (compact ? 42 : 55) * scale,
        opacity: title, transform: [{ translateX: (1 - title) * 14 }],
      }]}>MyDoc</Text>
      <Text maxFontSizeMultiplier={1.2} style={[styles.subtitle, {
        fontSize: (compact ? 13 : 16) * scale,
        lineHeight: (compact ? 18 : 21) * scale * fontLimit,
        opacity: subtitle, transform: [{ translateY: (1 - subtitle) * 8 }],
      }]}>Медицина в одном приложении</Text>
    </View>
    {(!standalone || time === duration) && <Pressable accessibilityRole="button" style={styles.control}
      onPress={standalone ? () => { setTime(0); setPlay(value => value + 1); } : onFinish}>
      <Text style={styles.controlLabel}>{standalone ? 'Повторить' : 'Пропустить'}</Text>
    </Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', backgroundColor: '#f3f5f2' },
  wordmark: { position: 'absolute', gap: 3 },
  title: { color: navy, fontWeight: '800', letterSpacing: -1.5 },
  subtitle: { color: '#087b79', fontWeight: '600' },
  control: { position: 'absolute', alignSelf: 'center', bottom: 30, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  controlLabel: { color: '#456579', fontSize: 14, fontWeight: '600' },
});
