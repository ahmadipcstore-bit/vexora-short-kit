// story.js — the 3D world + camera journey + beats + labels. Contract:
//   STORY.build()  builds everything once (VX3.world, objects, VX3._cam track, VXL.add labels, beat() registry, SFX cue sheet,
//                  and LAST the cover: VXC.cover({...}) — SKILL §10.0, docs/05)
//   VX.on(10, t => …) updates objects from global time t (pure function of t). Place the camera with VX3._cam(t) (the cover wraps it).
//   Timeline: frames 0–14 (0–0.5 s = COVER) are the cover; the first story beat is at COVER, the voice starts at COVER + META.lead.
// See docs/03-world-and-story-api.md and examples/phone_camera/story.js.
window.SFX = [];
window.STORY = {
  build() {
    const X = VX3.world({ palette: META.accent, seed: 3, strength: .07 });   // §9.3
    VXS.studio(X); VXS.floor(X, { y: -1.25 });                         // SKILL §6b.1
    const g = VXS.chip(); X.scene.add(g); X.rig([0, 0, 0], 1); VXS.finish(X);   // replace with the topic's hero
    VX3._cam = VX3.cam([{ t: COVER, ...VXS.frame(g, { dir: [.4, -.2, 1] }) }, { t: TOTAL, ...VXS.frame(g, { dir: [-.4, .2, 1] }) }]);
    SENT.forEach((s, i) => beat(i, 'sentence ' + i, i === 0 ? Math.max(COVER, s.s) : s.s));   // first story event at COVER (0.5 s)
    VX.on(10, t => { g.rotation.y = .18 * Math.sin(t * .35); VX3.place(X.camera, VX3._cam(t)); });
    // COVER: hero large + dramatic light + 2–6 word Persian title; the camera then flows from this framing into the track above
    VXC.cover({ title: 'عنوان کوتاه کاور', shot: VXS.frame(g, { dir: [.3, -.25, 1], rect: { x0: 120, x1: 600, y0: 300, y1: 780 } }), hero: g });
  }
};
