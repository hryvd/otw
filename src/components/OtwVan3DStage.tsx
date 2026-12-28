"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildOtwL300, type OtwL300Handle } from "@/lib/buildOtwL300";

/**
 * Stapled Hero 3/4 · Take-Off Mode · Lights ON · True Transparent Canvas
 * Zero rectangular edges, zero dark seam box, full-bleed integration with the hero section!
 */
const HERO_CAM_POS = new THREE.Vector3(5.38, 1.96, 4.72);
const HERO_CAM_TARGET = new THREE.Vector3(-0.08, 0.88, 0.0);

export default function OtwVan3DStage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 640;

    // 100% Transparent WebGL Canvas so the hero background & glows blend with ZERO edge seam!
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = null; // Pure transparency — no dark box!

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.copy(HERO_CAM_POS);
    camera.lookAt(HERO_CAM_TARGET);

    // Clean Automotive Studio Lighting
    const ambientLight = new THREE.HemisphereLight(0xeef7ff, 0x0b1018, 0.72);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
    keyLight.position.set(5.4, 8.4, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    // Subtle Brand Rim Lights
    const cyanRim = new THREE.PointLight(0x00d5ff, 8.5, 12, 1.5);
    cyanRim.position.set(-3.4, 2.35, 2.7);
    scene.add(cyanRim);

    const amberFrontRim = new THREE.PointLight(0xffb000, 4.8, 10, 1.6);
    amberFrontRim.position.set(4.1, 1.45, -1.8);
    scene.add(amberFrontRim);

    // Softly Faded Shadow & Wet-Road Reflection Pool Directly Under the Van
    // Reaches alpha=0 well before any canvas edge so there is NEVER a visible border!
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 512;
    shadowCanvas.height = 512;
    const sCtx = shadowCanvas.getContext("2d");
    if (sCtx) {
      const sg = sCtx.createRadialGradient(256, 256, 20, 256, 256, 240);
      sg.addColorStop(0.0, "rgba(0, 0, 0, 0.85)");
      sg.addColorStop(0.42, "rgba(7, 11, 18, 0.58)");
      sg.addColorStop(0.72, "rgba(7, 11, 18, 0.16)");
      sg.addColorStop(1.0, "rgba(7, 11, 18, 0)");
      sCtx.fillStyle = sg;
      sCtx.fillRect(0, 0, 512, 512);
    }
    const groundShadowTex = new THREE.CanvasTexture(shadowCanvas);

    const groundShadowMat = new THREE.MeshBasicMaterial({
      map: groundShadowTex,
      transparent: true,
      depthWrite: false,
    });
    const groundShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 4.4),
      groundShadowMat
    );
    groundShadow.rotation.x = -Math.PI / 2;
    groundShadow.position.set(-0.15, 0.002, 0.15);
    scene.add(groundShadow);

    // Animated Road Lane Dashes that smoothly fade in & out by distance (zero clipped edges!)
    const dashGroup = new THREE.Group();
    const dashEntries: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
    const dashGeom = new THREE.PlaneGeometry(1.05, 0.075);
    dashGeom.rotateX(-Math.PI / 2);
    for (const zLane of [-1.65, 1.85]) {
      for (let i = -3; i <= 3; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
        });
        const m = new THREE.Mesh(dashGeom, mat);
        m.position.set(i * 2.2, 0.004, zLane);
        dashGroup.add(m);
        dashEntries.push({ mesh: m, mat });
      }
    }
    scene.add(dashGroup);

    // Subtle pointer parallax around the stapled Hero 3/4 pose
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    const handlePointerMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      pointerTarget.x = Math.max(-1, Math.min(1, nx));
      pointerTarget.y = Math.max(-1, Math.min(1, ny));
    };
    window.addEventListener("mousemove", handlePointerMove, { passive: true });

    // Load 2K OTW Livery Textures & Build Mitsubishi L300
    const loader = new THREE.TextureLoader();
    const loadTex = (url: string) =>
      new Promise<THREE.Texture | null>((resolve) => {
        loader.load(
          url,
          (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            resolve(tex);
          },
          undefined,
          () => resolve(null)
        );
      });

    let vanHandle: OtwL300Handle | null = null;
    let disposed = false;
    let rafId = 0;

    Promise.all([
      loadTex("/brand/textures/l300-side-right.png"),
      loadTex("/brand/textures/l300-side-left.png"),
      loadTex("/brand/textures/l300-front-badge.png"),
      loadTex("/brand/textures/l300-plate.png"),
      loadTex("/brand/textures/l300-rear-badge.png"),
    ]).then(([sideRight, sideLeft, frontBadge, plate, rearBadge]) => {
      if (disposed) return;
      const van = buildOtwL300({
        sideRight,
        sideLeft,
        frontBadge,
        plate,
        rearBadge,
      });
      van.setHeadlights(true);
      scene.add(van.root);
      vanHandle = van;
      setIsLoaded(true);
    });

    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * Math.min(1, dt * 3.0);
      pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * Math.min(1, dt * 3.0);

      camera.position.set(
        HERO_CAM_POS.x + pointerSmooth.x * 0.22,
        HERO_CAM_POS.y - pointerSmooth.y * 0.1 + Math.sin(elapsed * 0.9) * 0.02,
        HERO_CAM_POS.z - pointerSmooth.x * 0.15
      );
      camera.lookAt(HERO_CAM_TARGET);

      if (vanHandle) {
        // Alive engine revving + subtle torque nose-lift in Take-Off Mode
        const idleBounce =
          Math.sin(elapsed * 8.5) * 0.004 + Math.sin(elapsed * 2.1) * 0.007;
        const revVibration = Math.sin(elapsed * 32) * 0.0028;
        vanHandle.chassis.position.y = idleBounce + revVibration + 0.012;
        vanHandle.chassis.rotation.z = 0.019 + Math.sin(elapsed * 2.0) * 0.003;

        // Wheels spinning crisply
        for (const wheel of vanHandle.wheels) {
          wheel.rotation.z -= 12.5 * dt;
        }

        // Silky feathered neon trails surging vibrantly inside the frame
        const pulse = 0.9 + Math.sin(elapsed * 7.2) * 0.1;
        vanHandle.neonTrails.scale.x = 1.04 + Math.sin(elapsed * 4.8) * 0.03;
        vanHandle.neonTrails.position.x = -0.04;
        vanHandle.trailMaterials.forEach((mat, idx) => {
          const isCore = idx % 2 === 0;
          mat.opacity = (isCore ? 0.96 : 0.72) * pulse;
        });

        for (const beam of vanHandle.headlightBeams) {
          const bMat = beam.material as THREE.MeshBasicMaterial;
          bMat.opacity = 0.56 + Math.sin(elapsed * 4.0) * 0.05;
        }
      }

      // Stream dashed lane lines with tight smooth radial fade well before any edge
      for (const entry of dashEntries) {
        entry.mesh.position.x -= 10.5 * dt;
        if (entry.mesh.position.x < -6.6) entry.mesh.position.x += 13.2;
        const distFromCenter = Math.abs(entry.mesh.position.x + 0.15);
        const fade = Math.max(0, 1 - distFromCenter / 3.8);
        entry.mat.opacity = 0.32 * fade * fade;
      }

      renderer.render(scene, camera);
    };

    animate();

    const ro = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handlePointerMove);
      ro.disconnect();
      pmrem.dispose();
      envTex.dispose();
      groundShadowTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full select-none">
      {/* Pure-alpha 4-edge silk feather mask over transparent WebGL canvas:
          Van sits 100% opaque in the center; all 4 outer margins melt smoothly to transparent with ZERO harsh cuts! */}
      <div
        className="relative h-[430px] w-full sm:h-[520px] lg:h-[620px]"
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, #000 14%, #000 88%, transparent 100%), linear-gradient(to bottom, transparent 0%, #000 12%, #000 84%, transparent 100%)",
          WebkitMaskComposite: "source-in",
          maskImage:
            "linear-gradient(to right, transparent 0%, #000 14%, #000 88%, transparent 100%), linear-gradient(to bottom, transparent 0%, #000 12%, #000 84%, transparent 100%)",
          maskComposite: "intersect",
        }}
      >
        <div
          ref={containerRef}
          className="h-full w-full"
          aria-label="OTW White Mitsubishi L300 3D Render Ready to Take Off"
        />

        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#00FF78]/25 border-t-[#00FF78]" />
            <p className="text-sm font-semibold text-[#C9D3E0]">
              Starting the OTW Mitsubishi L300...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
