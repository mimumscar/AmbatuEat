import { View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Stop, Rect, Path, Circle, Ellipse, G } from 'react-native-svg';

// Decorative landscape, never presented as a map or a real place.
export default function Landscape() {
  return <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={{ flex: 1 }}><Svg width="100%" height="100%" viewBox="0 0 400 360" preserveAspectRatio="xMidYMid slice">
    <Defs>
      <LinearGradient id="sky" x2="0" y2="1"><Stop stopColor="#8AD7F0" /><Stop offset=".68" stopColor="#E5F9FD" /><Stop offset="1" stopColor="#EFFBE3" /></LinearGradient>
      <LinearGradient id="hill" x2=".4" y2="1"><Stop stopColor="#C9ED6E" /><Stop offset="1" stopColor="#63AC37" /></LinearGradient>
      <LinearGradient id="front" x2="0" y2="1"><Stop stopColor="#B8DD5B" /><Stop offset="1" stopColor="#73B737" /></LinearGradient>
      <LinearGradient id="water" x2="1" y2="1"><Stop stopColor="#C4F6F7" /><Stop offset="1" stopColor="#4EBAD5" /></LinearGradient>
      <RadialGradient id="sun"><Stop stopColor="#FFFFFF" /><Stop offset=".35" stopColor="#FFFFFF" stopOpacity=".9" /><Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></RadialGradient>
    </Defs>
    <Rect width="400" height="360" fill="url(#sky)" />
    <Circle cx="330" cy="68" r="100" fill="url(#sun)" />
    <G fill="#FFFFFF" opacity=".65"><Ellipse cx="310" cy="116" rx="55" ry="10" /><Ellipse cx="333" cy="106" rx="25" ry="18" /><Ellipse cx="245" cy="142" rx="60" ry="7" /></G>
    <Path d="M-30 285 Q90 194 228 245 Q330 185 440 220 L440 380 H-30Z" fill="#B1D873" />
    <Path d="M-30 318 Q85 201 262 272 Q346 285 430 248 L430 380 H-30Z" fill="url(#hill)" />
    <Path d="M126 360 Q310 286 239 266 Q208 253 255 242 Q229 250 258 259 Q335 286 217 360Z" fill="url(#water)" />
    <Path d="M-10 324 Q30 295 94 304 Q152 312 176 360 H-10Z" fill="url(#front)" />
    <Path d="M315 360 Q341 301 411 300 V370Z" fill="url(#front)" />
    <G fill="#488D37"><Path d="M340 282 l10-50 10 50Z" /><Path d="M363 294 l11-59 12 59Z" /><Path d="M52 291 l9-47 10 47Z" /></G>
    <G fill="#FFFFFF" opacity=".5"><Ellipse cx="232" cy="318" rx="25" ry="2" /><Ellipse cx="271" cy="293" rx="20" ry="1.5" /></G>
    <G fill="none" stroke="#FFFFFF" strokeWidth="1.5" opacity=".8"><Circle cx="345" cy="190" r="20" /><Circle cx="306" cy="220" r="8" /><Circle cx="379" cy="155" r="10" /></G>
  </Svg></View>;
}
