// Minimal stand-in for the npm `postprocessing` package.
// The n8ao bundle (dist/N8AO.js) imports only `Pass` from "postprocessing", and only for its
// N8AOPostPass variant (pmndrs/postprocessing composer). VEXORA renders with three.js'
// EffectComposer + N8AOPass (the three.js variant), which never touches N8AOPostPass.
// The import map points "postprocessing" here so the bundle loads fully offline with no extra package.
export class Pass {
  constructor() { this.enabled = true; this.needsSwap = true; this.renderToScreen = false; }
  setSize() {}
  initialize() {}
  dispose() {}
  render() {}
}
