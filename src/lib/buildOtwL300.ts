import * as THREE from "three";

export interface OtwL300Textures {
  sideRight?: THREE.Texture | null;
  sideLeft?: THREE.Texture | null;
  frontBadge?: THREE.Texture | null;
  plate?: THREE.Texture | null;
  rearBadge?: THREE.Texture | null;
}

export interface OtwL300Handle {
  root: THREE.Group;
  chassis: THREE.Group;
  wheels: THREE.Group[];
  headlightMaterials: THREE.MeshStandardMaterial[];
  fogLightMaterials: THREE.MeshStandardMaterial[];
  taillightMaterials: THREE.MeshStandardMaterial[];
  headlightBeams: THREE.Mesh[];
  neonTrails: THREE.Group;
  trailMaterials: THREE.MeshBasicMaterial[];
  setHeadlights: (on: boolean) => void;
}

/**
 * Helper: Creates a rounded rectangle THREE.Shape centered at (0, 0)
 */
function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const radius = Math.min(r, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + radius, -hh);
  s.lineTo(hw - radius, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  s.lineTo(hw, hh - radius);
  s.quadraticCurveTo(hw, hh, hw - radius, hh);
  s.lineTo(-hw + radius, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  s.lineTo(-hw, -hh + radius);
  s.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);
  return s;
}

/**
 * Helper: Creates the side-profile 2D shape of the Mitsubishi L300
 * inset by `inset` meters so ExtrudeGeometry bevel expands to exact physical bounds:
 *   X: [-2.20, +2.20] (rear to front), Y: [0.28, 1.98]
 */
function buildL300SideProfileShape(inset: number, includeWheelCutouts: boolean): THREE.Shape {
  const s = new THREE.Shape();

  const xRear = -2.2 + inset;
  const xFront = 2.2 - inset;
  const yBot = 0.28 + inset;
  const yRoof = 1.98 - inset;
  const xRoofFront = 1.62 - inset * 0.4;
  const xBrow = xFront;
  const yBrow = 1.14;

  const rearAxleX = -1.04;
  const frontAxleX = 1.36;
  const axleY = 0.37;
  // When extruded with outward bevel `inset`, inner cutouts shrink by `inset`,
  // so add `inset` to the cutout radius to keep the final clear arch opening at 0.435m.
  const archR = 0.435 + inset;

  const rCorner = Math.max(0.03, 0.11 - inset * 0.6);

  // Start rear bottom
  s.moveTo(xRear + rCorner, yBot);

  if (includeWheelCutouts) {
    // Line to rear wheel arch entry
    const rearEntryX = rearAxleX - Math.sqrt(Math.max(0.01, archR * archR - (yBot - axleY) ** 2));
    const rearExitX = rearAxleX + Math.sqrt(Math.max(0.01, archR * archR - (yBot - axleY) ** 2));
    const frontEntryX = frontAxleX - Math.sqrt(Math.max(0.01, archR * archR - (yBot - axleY) ** 2));
    const frontExitX = frontAxleX + Math.sqrt(Math.max(0.01, archR * archR - (yBot - axleY) ** 2));

    const startAngle = Math.atan2(yBot - axleY, rearEntryX - rearAxleX);
    const endAngle = Math.atan2(yBot - axleY, rearExitX - rearAxleX);

    s.lineTo(rearEntryX, yBot);
    s.absarc(rearAxleX, axleY, archR, startAngle, endAngle, true);

    s.lineTo(frontEntryX, yBot);
    const fStart = Math.atan2(yBot - axleY, frontEntryX - frontAxleX);
    const fEnd = Math.atan2(yBot - axleY, frontExitX - frontAxleX);
    s.absarc(frontAxleX, axleY, archR, fStart, fEnd, true);
  }

  // Front bottom corner
  s.lineTo(xFront - rCorner, yBot);
  s.quadraticCurveTo(xFront, yBot, xFront, yBot + rCorner);

  // Front vertical nose up to windshield brow
  s.lineTo(xBrow, yBrow - 0.08);
  s.quadraticCurveTo(xBrow, yBrow, xBrow - 0.04, yBrow + 0.07);

  // Steep raked L300 windshield up to roof brow
  s.lineTo(xRoofFront + 0.08, yRoof - 0.05);
  s.quadraticCurveTo(xRoofFront, yRoof, xRoofFront - 0.12, yRoof);

  // Flat slightly crisp roofline to rear corner
  s.lineTo(xRear + rCorner * 1.4, yRoof);
  s.quadraticCurveTo(xRear, yRoof, xRear, yRoof - rCorner * 1.4);

  // Rear vertical face down to bottom rear corner
  s.lineTo(xRear, yBot + rCorner);
  s.quadraticCurveTo(xRear, yBot, xRear + rCorner, yBot);

  return s;
}

/**
 * Helper: Creates the front cab trapezoidal window shape (matches raked A-pillar)
 */
function buildFrontSideWindowShape(wTop: number, wBot: number, h: number, r: number): THREE.Shape {
  // Bottom edge runs from x = 0 (B-pillar side) to x = wBot (front A-pillar side)
  // Top edge runs from x = 0 to x = wTop (shorter because windshield slopes back)
  const s = new THREE.Shape();
  s.moveTo(r, 0);
  s.lineTo(wBot - r, 0);
  s.quadraticCurveTo(wBot, 0, wBot - r * 0.45, r * 0.9);
  s.lineTo(wTop + r * 0.45, h - r * 0.9);
  s.quadraticCurveTo(wTop, h, wTop - r, h);
  s.lineTo(r, h);
  s.quadraticCurveTo(0, h, 0, h - r);
  s.lineTo(0, r);
  s.quadraticCurveTo(0, 0, r, 0);
  return s;
}

/**
 * Helper: Creates a planar side decal mesh matching the flat body side with exact UV mapping
 * matching scripts/generate-textures.mjs:
 *   x in [-2.20, +2.20] -> u in [0, 1] (right) or [1, 0] (left)
 *   y in [ 0.28,  1.98] -> v in [0, 1]
 */
function buildSideDecalMesh(
  side: "right" | "left",
  texture: THREE.Texture | null | undefined,
  zPlane: number
): THREE.Mesh | null {
  if (!texture) return null;

  // Use inset 0.058 so decal sits purely on the flat side panel inside the beveled edge
  const shape = buildL300SideProfileShape(0.058, true);
  const geom = new THREE.ShapeGeometry(shape, 28);

  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const uNorm = (x - -2.2) / 4.4;
    const vNorm = (y - 0.28) / 1.7;
    uvs[i * 2] = side === "right" ? uNorm : 1 - uNorm;
    uvs[i * 2 + 1] = vNorm;
  }
  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

  // If left side (-Z), flip triangle winding so normals face -Z without mirroring texture!
  if (side === "left" && geom.index) {
    const idx = geom.index.array;
    for (let i = 0; i < idx.length; i += 3) {
      const tmp = idx[i + 1];
      (idx as Uint16Array | Uint32Array)[i + 1] = idx[i + 2];
      (idx as Uint16Array | Uint32Array)[i + 2] = tmp;
    }
    geom.computeVertexNormals();
  }

  const mat = new THREE.MeshPhysicalMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.03,
    roughness: 0.22,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.45,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = side === "right" ? "OTW_Decal_RightSide" : "OTW_Decal_LeftSide";
  mesh.position.z = zPlane;
  return mesh;
}

/**
 * Helper: Builds a sculpted automotive wheel matching the OTW Brand Kit render:
 * - Rounded-profile black rubber tire
 * - Brushed chrome 5-spoke alloy rim
 * - Glowing Sky Cyan (#00D5FF) inner rim accent ring
 * - Drive Amber (#FFB000) center hub cap
 */
function buildOtwWheel(name: string, facingSide: 1 | -1): THREE.Group {
  const wheel = new THREE.Group();
  wheel.name = name;

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x161a21,
    roughness: 0.78,
    metalness: 0.06,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe6eef6,
    roughness: 0.14,
    metalness: 0.92,
  });

  const darkAlloyMat = new THREE.MeshStandardMaterial({
    color: 0x1c222b,
    roughness: 0.45,
    metalness: 0.72,
  });

  const cyanRingMat = new THREE.MeshStandardMaterial({
    color: 0x00d5ff,
    emissive: 0x00d5ff,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.25,
  });

  const amberCapMat = new THREE.MeshStandardMaterial({
    color: 0xffb000,
    emissive: 0xffa000,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.4,
  });

  // Sculpted tire cross-section via LatheGeometry (axis Y -> rotated to Z)
  const hw = 0.115; // half width (total tire width 23cm)
  const rInner = 0.225;
  const rOuter = 0.368;
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(rInner, -hw * 0.85),
    new THREE.Vector2(rInner + 0.02, -hw),
    new THREE.Vector2(rOuter - 0.045, -hw),
    new THREE.Vector2(rOuter - 0.01, -hw * 0.86),
    new THREE.Vector2(rOuter, -hw * 0.65),
    new THREE.Vector2(rOuter, hw * 0.65),
    new THREE.Vector2(rOuter - 0.01, hw * 0.86),
    new THREE.Vector2(rOuter - 0.045, hw),
    new THREE.Vector2(rInner + 0.02, hw),
    new THREE.Vector2(rInner, hw * 0.85),
    new THREE.Vector2(rInner, -hw * 0.85),
  ];
  const tireGeom = new THREE.LatheGeometry(profile, 48);
  tireGeom.rotateX(Math.PI / 2);
  const tireMesh = new THREE.Mesh(tireGeom, tireMat);
  tireMesh.name = `${name}_Tire`;
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  wheel.add(tireMesh);

  // Inner brake disc / wheel drum backing
  const drumGeom = new THREE.CylinderGeometry(0.215, 0.215, 0.16, 28);
  drumGeom.rotateX(Math.PI / 2);
  const drum = new THREE.Mesh(drumGeom, darkAlloyMat);
  drum.position.z = -facingSide * 0.02;
  wheel.add(drum);

  // Outer chrome rim lip
  const rimLipGeom = new THREE.TorusGeometry(0.226, 0.018, 12, 36);
  const rimLip = new THREE.Mesh(rimLipGeom, chromeMat);
  rimLip.position.z = facingSide * 0.095;
  wheel.add(rimLip);

  // Signature OTW Glowing Sky Cyan inner rim ring (#00D5FF)
  const cyanRingGeom = new THREE.TorusGeometry(0.194, 0.014, 12, 36);
  const cyanRing = new THREE.Mesh(cyanRingGeom, cyanRingMat);
  cyanRing.position.z = facingSide * 0.072;
  wheel.add(cyanRing);

  // 5 Chrome Radial Alloy Spokes
  const spokeGeom = new THREE.BoxGeometry(0.042, 0.21, 0.024);
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    const spoke = new THREE.Mesh(spokeGeom, chromeMat);
    spoke.position.set(
      Math.cos(angle) * 0.105,
      Math.sin(angle) * 0.105,
      facingSide * 0.088
    );
    spoke.rotation.z = angle - Math.PI / 2;
    wheel.add(spoke);
  }

  // Chrome center hub collar
  const hubGeom = new THREE.CylinderGeometry(0.064, 0.068, 0.036, 24);
  hubGeom.rotateX(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeom, chromeMat);
  hub.position.z = facingSide * 0.092;
  wheel.add(hub);

  // Signature Drive Amber (#FFB000) center cap
  const capGeom = new THREE.CylinderGeometry(0.036, 0.042, 0.024, 24);
  capGeom.rotateX(Math.PI / 2);
  const cap = new THREE.Mesh(capGeom, amberCapMat);
  cap.position.z = facingSide * 0.106;
  wheel.add(cap);

  return wheel;
}

/**
 * Builds the complete, high-detail, render-ready 3D Mitsubishi L300 Van in OTW Livery.
 * Works identically in browser (WebGL live 3D showcase) and Node (GLB export).
 */
export function buildOtwL300(textures: OtwL300Textures = {}): OtwL300Handle {
  const root = new THREE.Group();
  root.name = "OTW_Mitsubishi_L300_Scene";

  const chassis = new THREE.Group();
  chassis.name = "OTW_L300_Chassis";
  root.add(chassis);

  // ===== SHARED PBR MATERIALS =====
  const pearlWhitePaint = new THREE.MeshPhysicalMaterial({
    color: 0xf2f6fb,
    roughness: 0.2,
    metalness: 0.08,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
  });

  const tintedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x101723,
    roughness: 0.05,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  const rubberTrimMat = new THREE.MeshStandardMaterial({
    color: 0x13171f,
    roughness: 0.72,
    metalness: 0.08,
  });

  const bumperCharcoalMat = new THREE.MeshStandardMaterial({
    color: 0x161b23,
    roughness: 0.58,
    metalness: 0.08,
    envMapIntensity: 0.28,
  });

  const darkGrilleMat = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    roughness: 0.36,
    metalness: 0.55,
  });

  const chromeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe2eaf2,
    roughness: 0.12,
    metalness: 0.94,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xeef8ff,
    emissiveIntensity: 2.4,
    roughness: 0.08,
    metalness: 0.1,
  });

  const fogLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdff6ff,
    emissiveIntensity: 1.9,
    roughness: 0.1,
  });

  const amberSignalMat = new THREE.MeshStandardMaterial({
    color: 0xffb000,
    emissive: 0xff9400,
    emissiveIntensity: 1.7,
    roughness: 0.18,
  });

  const taillightRedMat = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xff1133,
    emissiveIntensity: 1.85,
    roughness: 0.18,
  });

  // ===== 1. MAIN SCULPTED BODY SHELL =====
  const bodyGroup = new THREE.Group();
  bodyGroup.name = "OTW_L300_Body";
  chassis.add(bodyGroup);

  const bevelSize = 0.065;
  const bevelThickness = 0.075;
  const bodyDepth = 1.6; // + 2 * 0.075 bevel = 1.75m total width (z: -0.875 .. +0.875)
  const bodyShape = buildL300SideProfileShape(bevelSize, true);
  const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
    depth: bodyDepth,
    bevelEnabled: true,
    bevelSegments: 10,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 36,
  });
  bodyGeom.translate(0, 0, -bodyDepth / 2);

  const bodyMesh = new THREE.Mesh(bodyGeom, pearlWhitePaint);
  bodyMesh.name = "OTW_L300_Shell";
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // Subtle dark underbody pan & chassis box (narrower than inner tire track +/-0.67m so zero wheel clipping)
  const underbodyGeom = new THREE.BoxGeometry(3.84, 0.18, 1.2);
  const underbody = new THREE.Mesh(underbodyGeom, rubberTrimMat);
  underbody.name = "OTW_Underbody";
  underbody.position.set(-0.08, 0.29, 0);
  bodyGroup.add(underbody);

  // Dark wheel-well inner arch housings (open-ended arch ceiling + recessed inner backing wall behind tires!)
  const archLinerMat = rubberTrimMat.clone();
  archLinerMat.side = THREE.DoubleSide;
  const axles = [-1.04, 1.36];
  for (const ax of axles) {
    // Open-ended curved arch ceiling surrounding the upper tire cleanly
    const wellCeilingGeom = new THREE.CylinderGeometry(0.432, 0.432, 1.72, 28, 1, true, 0, Math.PI);
    wellCeilingGeom.rotateX(Math.PI / 2);
    const wellCeiling = new THREE.Mesh(wellCeilingGeom, archLinerMat);
    wellCeiling.position.set(ax, 0.37, 0);
    bodyGroup.add(wellCeiling);

    // Solid dark inner chassis wall strictly between left & right tires (z: -0.60 .. +0.60)
    const innerBackingGeom = new THREE.CylinderGeometry(0.428, 0.428, 1.2, 24, 1, false, 0, Math.PI);
    innerBackingGeom.rotateX(Math.PI / 2);
    const innerBacking = new THREE.Mesh(innerBackingGeom, rubberTrimMat);
    innerBacking.position.set(ax, 0.37, 0);
    bodyGroup.add(innerBacking);

    // Subtle dark rubber fender arch trim lips on left & right sides
    for (const side of [1, -1] as const) {
      const lipGeom = new THREE.TorusGeometry(0.435, 0.015, 8, 28, Math.PI * 0.94);
      const lip = new THREE.Mesh(lipGeom, rubberTrimMat);
      lip.position.set(ax, 0.37, side * 0.876);
      lip.rotation.z = Math.PI * 0.03;
      bodyGroup.add(lip);
    }
  }

  // Iconic L300 dark rocker side-step bar between front & rear wheels on both sides
  for (const side of [1, -1] as const) {
    const stepGeom = new THREE.BoxGeometry(1.44, 0.055, 0.08);
    const step = new THREE.Mesh(stepGeom, bumperCharcoalMat);
    step.position.set(0.16, 0.29, side * 0.865);
    bodyGroup.add(step);

    // Roof rain-gutter rail trim
    const railGeom = new THREE.BoxGeometry(3.52, 0.022, 0.028);
    const rail = new THREE.Mesh(railGeom, rubberTrimMat);
    rail.position.set(-0.22, 1.945, side * 0.822);
    bodyGroup.add(rail);
  }

  // Side Livery Vinyl Decal Overlays (exact brand kit stripes + OTW logo)
  const rightDecal = buildSideDecalMesh("right", textures.sideRight, 0.878);
  if (rightDecal) bodyGroup.add(rightDecal);

  const leftDecal = buildSideDecalMesh("left", textures.sideLeft, -0.878);
  if (leftDecal) bodyGroup.add(leftDecal);

  // ===== 2. TINTED GLOSSY WINDOWS & RUBBER FRAMES =====
  const windowsGroup = new THREE.Group();
  windowsGroup.name = "OTW_L300_Windows";
  chassis.add(windowsGroup);

  const addSideWindow = (
    shape: THREE.Shape,
    frameShape: THREE.Shape,
    xOffset: number,
    yOffset: number
  ) => {
    const glassGeom = new THREE.ShapeGeometry(shape, 16);
    const frameGeom = new THREE.ShapeGeometry(frameShape, 16);

    for (const side of [1, -1] as const) {
      const frame = new THREE.Mesh(frameGeom, rubberTrimMat);
      frame.position.set(xOffset, yOffset, side * 0.879);
      if (side === -1) {
        frame.scale.x = -1;
        // Mirror around local origin? Simpler: rotateY(PI) handles mirror cleanly if shape is symmetric,
        // or use DoubleSide for thin side window frames!
      }
      windowsGroup.add(frame);

      const glass = new THREE.Mesh(glassGeom, tintedGlassMat);
      glass.position.set(xOffset, yOffset, side * 0.883);
      windowsGroup.add(glass);
    }
  };

  // Ensure side window frames & glass render cleanly on both +Z and -Z
  const sideGlassMat = tintedGlassMat.clone();
  sideGlassMat.side = THREE.DoubleSide;
  const sideFrameMat = rubberTrimMat.clone();
  sideFrameMat.side = THREE.DoubleSide;

  const placeBothSides = (
    shape: THREE.Shape,
    frameShape: THREE.Shape,
    xPos: number,
    yPos: number,
    label: string
  ) => {
    const gGeom = new THREE.ShapeGeometry(shape, 16);
    const fGeom = new THREE.ShapeGeometry(frameShape, 16);
    for (const side of [1, -1] as const) {
      const f = new THREE.Mesh(fGeom, sideFrameMat);
      f.name = `${label}_Frame_${side > 0 ? "R" : "L"}`;
      f.position.set(xPos, yPos, side * 0.879);
      windowsGroup.add(f);

      const g = new THREE.Mesh(gGeom, sideGlassMat);
      g.name = `${label}_Glass_${side > 0 ? "R" : "L"}`;
      g.position.set(xPos, yPos, side * 0.883);
      windowsGroup.add(g);
    }
  };
  void addSideWindow;

  // Rear Long Side Window: x from -2.01 to -0.58 (width 1.43, center -1.295), y center 1.49, height 0.62
  placeBothSides(
    roundedRectShape(1.42, 0.61, 0.085),
    roundedRectShape(1.48, 0.67, 0.105),
    -1.295,
    1.495,
    "RearSideWindow"
  );

  // Middle Sliding Door Window: x from -0.37 to +0.65 (width 1.02, center +0.14), y center 1.495, height 0.61
  placeBothSides(
    roundedRectShape(1.01, 0.61, 0.085),
    roundedRectShape(1.07, 0.67, 0.105),
    0.14,
    1.495,
    "SlidingWindow"
  );

  // Front Cab Side Window (trapezoid angled with raked A-pillar!)
  // Starts at x = +0.86 (B-pillar side), extends forward to x = +1.93 at bottom, +1.56 at top
  placeBothSides(
    buildFrontSideWindowShape(0.68, 1.04, 0.61, 0.085),
    buildFrontSideWindowShape(0.73, 1.1, 0.67, 0.105),
    0.86,
    1.19,
    "FrontCabWindow"
  );

  // Front Panoramic Raked Windshield (exact flush placement on beveled outer cab A-pillar plane)
  // Base silhouette runs from P1=(2.095, 1.21) to P2=(1.674, 1.865) -> dx=-0.421, dy=+0.655
  // Outward bevel normal offset (0.065m) places outer white plane center at (1.940, 1.573)
  const windshieldTilt = Math.atan2(0.421, 0.655);
  const wsGroup = new THREE.Group();
  wsGroup.name = "FrontWindshieldGroup";
  wsGroup.position.set(1.94, 1.573, 0);
  wsGroup.rotation.z = windshieldTilt;
  windowsGroup.add(wsGroup);

  const wsFrameGeom = new THREE.ShapeGeometry(roundedRectShape(1.52, 0.74, 0.07), 16);
  wsFrameGeom.rotateY(Math.PI / 2);
  const wsFrame = new THREE.Mesh(wsFrameGeom, rubberTrimMat);
  wsFrame.position.x = 0.009;
  wsGroup.add(wsFrame);

  const wsGlassGeom = new THREE.ShapeGeometry(roundedRectShape(1.44, 0.67, 0.055), 16);
  wsGlassGeom.rotateY(Math.PI / 2);
  const wsGlass = new THREE.Mesh(wsGlassGeom, tintedGlassMat);
  wsGlass.position.x = 0.015;
  wsGroup.add(wsGlass);

  // Dual Windshield Wipers mounted across lower front windshield
  for (const zWiper of [-0.3, 0.24]) {
    const wiperArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.44, 0.022),
      rubberTrimMat
    );
    wiperArm.position.set(0.029, -0.22, zWiper);
    wiperArm.rotation.x = 0.92;
    wsGroup.add(wiperArm);
  }

  // Rear Tailgate Window
  const rearWinFrameGeom = new THREE.ShapeGeometry(roundedRectShape(1.44, 0.66, 0.08), 16);
  rearWinFrameGeom.rotateY(-Math.PI / 2);
  const rearWinFrame = new THREE.Mesh(rearWinFrameGeom, rubberTrimMat);
  rearWinFrame.position.set(-2.203, 1.495, 0);
  windowsGroup.add(rearWinFrame);

  const rearWinGlassGeom = new THREE.ShapeGeometry(roundedRectShape(1.36, 0.59, 0.065), 16);
  rearWinGlassGeom.rotateY(-Math.PI / 2);
  const rearWinGlass = new THREE.Mesh(rearWinGlassGeom, tintedGlassMat);
  rearWinGlass.position.set(-2.207, 1.495, 0);
  windowsGroup.add(rearWinGlass);

  // ===== 3. ICONIC L300 FRONT FACE (GRILLE, HEADLIGHTS, SIGNALS, BUMPER, PLATE) =====
  const frontGroup = new THREE.Group();
  frontGroup.name = "OTW_L300_FrontFace";
  chassis.add(frontGroup);

  // Front OTW Emblem above the grille
  if (textures.frontBadge) {
    const badgeMat = new THREE.MeshPhysicalMaterial({
      map: textures.frontBadge,
      transparent: true,
      alphaTest: 0.03,
      roughness: 0.2,
      clearcoat: 0.8,
      envMapIntensity: 0.45,
    });
    const badgeGeom = new THREE.PlaneGeometry(0.46, 0.23);
    badgeGeom.rotateY(Math.PI / 2);
    const frontBadge = new THREE.Mesh(badgeGeom, badgeMat);
    frontBadge.name = "OTW_FrontEmblem";
    frontBadge.position.set(2.204, 0.99, 0);
    frontGroup.add(frontBadge);
  }

  // Recessed Dark Grille Housing + 3 Horizontal Metallic Louver Slats
  const grilleHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.27, 0.88),
    darkGrilleMat
  );
  grilleHousing.position.set(2.195, 0.72, 0);
  frontGroup.add(grilleHousing);

  for (const ySlat of [0.65, 0.72, 0.79]) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.022, 0.82),
      bumperCharcoalMat
    );
    slat.position.set(2.205, ySlat, 0);
    frontGroup.add(slat);
  }

  // Dual Rectangular Headlights + Chrome Surround + Vertical Amber Corner Signals
  const headlightBeams: THREE.Mesh[] = [];
  for (const side of [1, -1] as const) {
    // Chrome reflector housing frame
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.25, 0.27),
      chromeTrimMat
    );
    bezel.position.set(2.196, 0.72, side * 0.6);
    frontGroup.add(bezel);

    // Bright Glowing Rectangular LED Headlamp Lens
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.21, 0.23),
      headlightMat
    );
    lamp.name = side > 0 ? "Headlight_R" : "Headlight_L";
    lamp.position.set(2.203, 0.72, side * 0.6);
    frontGroup.add(lamp);

    // Vertical Amber Corner Turn Signal Lamp
    const cornerTurn = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.24, 0.088),
      amberSignalMat
    );
    cornerTurn.name = side > 0 ? "FrontSignal_R" : "FrontSignal_L";
    cornerTurn.position.set(2.2, 0.72, side * 0.785);
    frontGroup.add(cornerTurn);

    // Compact, softly feathered headlight road-spill glow (fades completely to 0 before edges)
    const beamGeom = new THREE.PlaneGeometry(1.65, 0.88);
    beamGeom.rotateX(-Math.PI / 2);
    let beamTex: THREE.CanvasTexture | null = null;
    if (typeof document !== "undefined") {
      const bc = document.createElement("canvas");
      bc.width = 256;
      bc.height = 128;
      const bctx = bc.getContext("2d");
      if (bctx) {
        const bg = bctx.createRadialGradient(48, 64, 4, 110, 64, 108);
        bg.addColorStop(0.0, "rgba(235, 248, 255, 0.42)");
        bg.addColorStop(0.4, "rgba(180, 232, 255, 0.15)");
        bg.addColorStop(0.85, "rgba(180, 232, 255, 0.02)");
        bg.addColorStop(1.0, "rgba(180, 232, 255, 0)");
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, 256, 128);
        beamTex = new THREE.CanvasTexture(bc);
        beamTex.colorSpace = THREE.SRGBColorSpace;
      }
    }
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      ...(beamTex ? { map: beamTex } : {}),
      transparent: true,
      opacity: beamTex ? 0.58 : 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(beamGeom, beamMat);
    beam.name = side > 0 ? "HeadlightBeam_R" : "HeadlightBeam_L";
    beam.position.set(2.82, 0.015, side * 0.56);
    frontGroup.add(beam);
    headlightBeams.push(beam);
  }

  // Chunky Dark Charcoal Front Bumper (beveled rounded look)
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.19, 1.82),
    bumperCharcoalMat
  );
  frontBumper.name = "FrontBumper";
  frontBumper.position.set(2.21, 0.41, 0);
  frontBumper.castShadow = true;
  frontGroup.add(frontBumper);

  // Bumper wrap-around side caps
  for (const side of [1, -1] as const) {
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.19, 0.08),
      bumperCharcoalMat
    );
    cap.position.set(2.14, 0.41, side * 0.87);
    frontGroup.add(cap);

    // Recessed White Rectangular Fog Lights in Front Bumper
    const fog = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.062, 0.16),
      fogLightMat
    );
    fog.name = side > 0 ? "FogLight_R" : "FogLight_L";
    fog.position.set(2.295, 0.395, side * 0.64);
    frontGroup.add(fog);
  }

  // Lower Front Skid Valance / Air Dam
  const frontValance = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.1, 1.46),
    rubberTrimMat
  );
  frontValance.position.set(2.13, 0.275, 0);
  frontGroup.add(frontValance);

  // Front OTW License Plate
  const plateMat = textures.plate
    ? new THREE.MeshStandardMaterial({
        map: textures.plate,
        roughness: 0.25,
        metalness: 0.1,
      })
    : new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });

  const plateGeom = new THREE.PlaneGeometry(0.42, 0.14);
  plateGeom.rotateY(Math.PI / 2);
  const frontPlate = new THREE.Mesh(plateGeom, plateMat);
  frontPlate.name = "OTW_LicensePlate_Front";
  frontPlate.position.set(2.303, 0.415, 0);
  frontGroup.add(frontPlate);

  // ===== 4. REAR FACE (TAILLIGHTS, TAILGATE BADGE, BUMPER, PLATE) =====
  const rearGroup = new THREE.Group();
  rearGroup.name = "OTW_L300_RearFace";
  chassis.add(rearGroup);

  for (const side of [1, -1] as const) {
    // Vertical Red LED Taillight Cluster
    const tailRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.34, 0.11),
      taillightRedMat
    );
    tailRed.name = side > 0 ? "Taillight_R" : "Taillight_L";
    tailRed.position.set(-2.2, 0.72, side * 0.775);
    rearGroup.add(tailRed);

    // Upper Amber Rear Indicator Segment
    const tailAmber = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.1, 0.11),
      amberSignalMat
    );
    tailAmber.position.set(-2.2, 0.94, side * 0.775);
    rearGroup.add(tailAmber);
  }

  // Rear OTW Tailgate Decal
  if (textures.rearBadge) {
    const rearBadgeMat = new THREE.MeshPhysicalMaterial({
      map: textures.rearBadge,
      transparent: true,
      alphaTest: 0.02,
      roughness: 0.18,
      clearcoat: 1.0,
    });
    const rbGeom = new THREE.PlaneGeometry(0.68, 0.34);
    rbGeom.rotateY(-Math.PI / 2);
    const rearBadge = new THREE.Mesh(rbGeom, rearBadgeMat);
    rearBadge.name = "OTW_RearEmblem";
    rearBadge.position.set(-2.204, 0.88, 0);
    rearGroup.add(rearBadge);
  }

  // Rear License Plate
  const rearPlateGeom = new THREE.PlaneGeometry(0.42, 0.14);
  rearPlateGeom.rotateY(-Math.PI / 2);
  const rearPlate = new THREE.Mesh(rearPlateGeom, plateMat);
  rearPlate.name = "OTW_LicensePlate_Rear";
  rearPlate.position.set(-2.205, 0.57, 0);
  rearGroup.add(rearPlate);

  // Rear Bumper
  const rearBumper = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.17, 1.82),
    bumperCharcoalMat
  );
  rearBumper.name = "RearBumper";
  rearBumper.position.set(-2.21, 0.39, 0);
  rearBumper.castShadow = true;
  rearGroup.add(rearBumper);

  // Exhaust Pipe Tip
  const exhaustGeom = new THREE.CylinderGeometry(0.032, 0.032, 0.22, 16);
  exhaustGeom.rotateZ(Math.PI / 2);
  const exhaust = new THREE.Mesh(exhaustGeom, chromeTrimMat);
  exhaust.position.set(-2.18, 0.25, -0.52);
  rearGroup.add(exhaust);

  // ===== 5. EXTERIOR HARDWARE (SIDE MIRRORS, HANDLES, SLIDING RAIL, SIDE MARKERS) =====
  const hardwareGroup = new THREE.Group();
  hardwareGroup.name = "OTW_L300_Mirrors_Hardware";
  chassis.add(hardwareGroup);

  for (const side of [1, -1] as const) {
    // Truck-style Side Mirror Assembly
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = side > 0 ? "SideMirror_R" : "SideMirror_L";
    mirrorGroup.position.set(1.88, 1.38, side * 0.99);

    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.26, 0.13),
      bumperCharcoalMat
    );
    housing.castShadow = true;
    mirrorGroup.add(housing);

    const mirrorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 0.23),
      chromeTrimMat
    );
    mirrorGlass.rotation.y = -Math.PI / 2;
    mirrorGlass.position.x = -0.05;
    mirrorGroup.add(mirrorGlass);

    // Angled Mirror Stalk connecting mirror cleanly to cab A-pillar
    const stalk = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.03, 0.17),
      rubberTrimMat
    );
    stalk.position.set(-0.04, -0.15, -side * 0.075);
    stalk.rotation.x = side * 0.42;
    mirrorGroup.add(stalk);

    hardwareGroup.add(mirrorGroup);

    // Front Door & Sliding Door Black Handles
    for (const xHandle of [0.9, -0.31]) {
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.145, 0.044, 0.034),
        bumperCharcoalMat
      );
      handle.position.set(xHandle, 1.03, side * 0.888);
      hardwareGroup.add(handle);
    }

    // Horizontal Sliding Door Track Rail Groove on rear panel
    const trackRail = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 0.026, 0.018),
      rubberTrimMat
    );
    trackRail.position.set(-1.26, 1.11, side * 0.88);
    hardwareGroup.add(trackRail);

    // Side Amber Marker Lamp on front cab cheek
    const sideMarker = new THREE.Mesh(
      new THREE.BoxGeometry(0.105, 0.044, 0.022),
      amberSignalMat
    );
    sideMarker.position.set(1.89, 0.81, side * 0.882);
    hardwareGroup.add(sideMarker);
  }

  // ===== 6. FOUR SIGNATURE OTW 5-SPOKE WHEELS =====
  const wheels: THREE.Group[] = [];
  const wheelConfigs: Array<{ name: string; x: number; z: number; side: 1 | -1 }> = [
    { name: "OTW_L300_Wheel_FR", x: 1.36, z: 0.785, side: 1 },
    { name: "OTW_L300_Wheel_FL", x: 1.36, z: -0.785, side: -1 },
    { name: "OTW_L300_Wheel_RR", x: -1.04, z: 0.785, side: 1 },
    { name: "OTW_L300_Wheel_RL", x: -1.04, z: -0.785, side: -1 },
  ];

  for (const cfg of wheelConfigs) {
    const w = buildOtwWheel(cfg.name, cfg.side);
    w.position.set(cfg.x, 0.37, cfg.z);
    root.add(w);
    wheels.push(w);
  }

  // ===== 7. NEON "WAITING TO TAKE OFF" LIGHT TRAILS (GREEN · CYAN · AMBER) =====
  // Uses true RGBA feathered CanvasTextures with NormalBlending so glowing trails look blazingly
  // vivid even on a 100% transparent WebGL canvas (zero alpha-premultiplication washout!)
  const createFeatheredStreakTex = (
    rgb: [number, number, number],
    isHalo: boolean
  ): THREE.CanvasTexture | null => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext("2d");
    if (!ctx) return null;

    const [r, g, b] = rgb;
    // Draw horizontal vibrant streak fading cleanly to alpha=0 at BOTH ends
    const gradX = ctx.createLinearGradient(0, 0, 512, 0);
    if (isHalo) {
      gradX.addColorStop(0.0, `rgba(${r},${g},${b},0)`);
      gradX.addColorStop(0.25, `rgba(${r},${g},${b},0.32)`);
      gradX.addColorStop(0.76, `rgba(${r},${g},${b},0.65)`);
      gradX.addColorStop(0.92, `rgba(${r},${g},${b},0.28)`);
      gradX.addColorStop(1.0, `rgba(${r},${g},${b},0)`);
    } else {
      gradX.addColorStop(0.0, `rgba(${r},${g},${b},0)`);
      gradX.addColorStop(0.22, `rgba(${r},${g},${b},0.85)`);
      gradX.addColorStop(0.78, `rgba(255,255,255,1)`);
      gradX.addColorStop(0.92, `rgba(${r},${g},${b},0.9)`);
      gradX.addColorStop(1.0, `rgba(${r},${g},${b},0)`);
    }
    ctx.fillStyle = gradX;
    ctx.fillRect(0, 0, 512, 128);

    // Mask vertically with silky Gaussian-style falloff so edges melt seamlessly
    ctx.globalCompositeOperation = "destination-in";
    const gradY = ctx.createLinearGradient(0, 0, 0, 128);
    gradY.addColorStop(0.0, "rgba(0,0,0,0)");
    gradY.addColorStop(isHalo ? 0.28 : 0.36, isHalo ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.8)");
    gradY.addColorStop(0.5, "rgba(0,0,0,1)");
    gradY.addColorStop(isHalo ? 0.72 : 0.64, isHalo ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.8)");
    gradY.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = gradY;
    ctx.fillRect(0, 0, 512, 128);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const neonTrails = new THREE.Group();
  neonTrails.name = "OTW_Neon_Takeoff_Trails";
  root.add(neonTrails);

  const trailSpecs: Array<{
    color: number;
    rgb: [number, number, number];
    z: number;
    width: number;
    length: number;
    xCenter: number;
    y: number;
  }> = [
    { color: 0x00ff78, rgb: [0, 255, 120], z: 0.94, width: 0.13, length: 4.3, xCenter: -0.95, y: 0.032 },
    { color: 0x00d5ff, rgb: [0, 213, 255], z: 1.11, width: 0.15, length: 4.75, xCenter: -1.18, y: 0.026 },
    { color: 0xffb000, rgb: [255, 176, 0], z: 1.28, width: 0.13, length: 4.2, xCenter: -1.35, y: 0.021 },
    // Subtle mirror streaks on far side for 360° hero shots
    { color: 0x00ff78, rgb: [0, 255, 120], z: -0.94, width: 0.1, length: 3.7, xCenter: -1.05, y: 0.032 },
    { color: 0x00d5ff, rgb: [0, 213, 255], z: -1.1, width: 0.11, length: 4.0, xCenter: -1.25, y: 0.026 },
    { color: 0xffb000, rgb: [255, 176, 0], z: -1.26, width: 0.1, length: 3.6, xCenter: -1.4, y: 0.021 },
  ];

  const trailMaterials: THREE.MeshBasicMaterial[] = [];

  for (let i = 0; i < trailSpecs.length; i++) {
    const t = trailSpecs[i];
    const coreTex = createFeatheredStreakTex(t.rgb, false);
    const haloTex = createFeatheredStreakTex(t.rgb, true);

    // Core glowing laser ribbon
    const coreMat = new THREE.MeshBasicMaterial({
      color: coreTex ? 0xffffff : t.color,
      ...(coreTex ? { map: coreTex } : {}),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    trailMaterials.push(coreMat);

    const coreGeom = new THREE.PlaneGeometry(t.length, t.width);
    coreGeom.rotateX(-Math.PI / 2);
    const coreMesh = new THREE.Mesh(coreGeom, coreMat);
    coreMesh.name = `NeonTrailCore_${i}`;
    coreMesh.position.set(t.xCenter, t.y, t.z);
    neonTrails.add(coreMesh);

    // Wide soft wet-asphalt reflection glow beneath the ribbon
    const haloMat = new THREE.MeshBasicMaterial({
      color: haloTex ? 0xffffff : t.color,
      ...(haloTex ? { map: haloTex } : {}),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    trailMaterials.push(haloMat);

    const haloGeom = new THREE.PlaneGeometry(t.length * 1.12, t.width * 5.2);
    haloGeom.rotateX(-Math.PI / 2);
    const haloMesh = new THREE.Mesh(haloGeom, haloMat);
    haloMesh.position.set(t.xCenter - 0.15, 0.01, t.z);
    neonTrails.add(haloMesh);
  }

  const setHeadlights = (on: boolean) => {
    headlightMat.emissiveIntensity = on ? 2.4 : 0.15;
    fogLightMat.emissiveIntensity = on ? 1.9 : 0.1;
    amberSignalMat.emissiveIntensity = on ? 1.7 : 0.25;
    taillightRedMat.emissiveIntensity = on ? 1.85 : 0.35;
    for (const beam of headlightBeams) {
      beam.visible = on;
    }
  };

  return {
    root,
    chassis,
    wheels,
    headlightMaterials: [headlightMat],
    fogLightMaterials: [fogLightMat],
    taillightMaterials: [taillightRedMat],
    headlightBeams,
    neonTrails,
    trailMaterials,
    setHeadlights,
  };
}
