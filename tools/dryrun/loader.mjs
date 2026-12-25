// resolve the bare specifier 'three' to the project's vendored build (node-only dry run, no browser)
import { pathToFileURL } from 'node:url';
const P = process.env.VX_PROJ;
export async function resolve(spec, ctx, next) {
  if (spec === 'three') return { url: pathToFileURL(`${P}/lib/vendor/three/three.module.min.js`).href, shortCircuit: true };
  return next(spec, ctx);
}
