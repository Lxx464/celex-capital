import { setConsoleFunction } from 'three';

/**
 * three.js logs through one hook (setConsoleFunction). We drop exactly one
 * known message and pass everything else on unchanged.
 *
 * Why: @react-three/fiber 9 (up to 9.8.2, the latest stable) creates a
 * `new THREE.Clock()` in every root, and three r183+ warns that Clock is
 * deprecated. We do not use Clock ourselves, and the warning cannot be fixed
 * from here; R3F replaces it with THREE.Timer only in v10. Remove this file
 * once the R3F version in use no longer creates a Clock.
 *
 * Imported by every module that mounts an R3F <Canvas>, before it mounts.
 */
const IGNORED = 'THREE.Clock: This module has been deprecated.';

setConsoleFunction((type, message, ...params) => {
  if (type === 'warn' && typeof message === 'string' && message.startsWith(IGNORED)) return;
  const log = console[type] || console.log;
  // three's default: an attached stack trace becomes an Error with the message.
  if (params[0]?.isStackTrace) log(params[0].getError(message));
  else log(message, ...params);
});
