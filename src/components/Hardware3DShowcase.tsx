import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw, Shield, Wind } from 'lucide-react';
import { PRODUCTS, type Product, type ProductCategory } from '../data/products';
import { formatINR } from '../utils/commerce';

interface Hardware3DShowcaseProps {
  onAddToCart: (product: Product) => void;
}

type ViewAngle = 'threeQuarter' | 'front' | 'side';

const VIEW_TARGETS: Record<ViewAngle, { pos: [number, number, number]; target: [number, number, number] }> = {
  threeQuarter: { pos: [3.6, 2.1, 4.4], target: [0, 0.05, 0] },
  front: { pos: [0, 0.55, 5.0], target: [0, 0.05, 0] },
  side: { pos: [4.8, 0.95, 1.0], target: [0, 0.05, 0] },
};

function createLedDisplayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#09152E';
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = '#3B82F6';
    ctx.font = 'bold 42px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('23°C', 110, 56);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(208, 42, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#93C5FD';
    ctx.font = '600 16px sans-serif';
    ctx.fillText('INVERTER', 128, 82);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBrushedMetalBump(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) {
      const shade = 115 + ((y * 17) % 28);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 128, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildSplitAcModel(bumpMap: THREE.CanvasTexture, ledTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();

  const pearlBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.28,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.85,
    bumpMap,
    bumpScale: 0.005,
  });
  const blueAccentMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.25,
    metalness: 0.45,
  });
  const redAccentMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.3,
    metalness: 0.35,
  });
  const darkThroatMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
    metalness: 0.1,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.25,
    metalness: 0.9,
  });

  // 1. Rear steel wall mounting plate
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.82, 0.08), trimMat);
  backPlate.position.set(0, 0.36, -0.42);
  backPlate.castShadow = true;
  backPlate.receiveShadow = true;
  group.add(backPlate);

  // 2. Main contoured indoor chassis (ExtrudeGeometry with smooth bevels)
  const profile = new THREE.Shape();
  profile.moveTo(-0.36, -0.42);
  profile.lineTo(0.32, -0.42);
  profile.quadraticCurveTo(0.46, -0.42, 0.46, -0.18);
  profile.lineTo(0.42, 0.34);
  profile.quadraticCurveTo(0.38, 0.46, 0.12, 0.46);
  profile.lineTo(-0.36, 0.46);
  profile.closePath();

  const chassisGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 2.75,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 4,
  });
  chassisGeo.center();
  const chassis = new THREE.Mesh(chassisGeo, pearlBodyMat);
  chassis.rotation.y = Math.PI / 2;
  chassis.position.set(0, 0.38, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // 3. Brushed metallic horizontal accent strip
  const trimBar = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.06, 0.05), trimMat);
  trimBar.position.set(0, 0.12, 0.46);
  group.add(trimBar);

  // 4. Blue & Red engineering accent fins on side bezel
  const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.42), blueAccentMat);
  blueStripe.position.set(1.41, 0.38, 0.05);
  group.add(blueStripe);

  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.14), redAccentMat);
  redStripe.position.set(1.41, 0.38, -0.26);
  group.add(redStripe);

  // 5. Recessed airflow outlet throat
  const throat = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.14, 0.24), darkThroatMat);
  throat.position.set(0, -0.02, 0.32);
  group.add(throat);

  // 6. Motorized airflow louver blade (tilted open)
  const louver = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.03, 0.14), pearlBodyMat);
  louver.position.set(0, -0.04, 0.43);
  louver.rotation.x = 0.48;
  group.add(louver);

  // 7. Upper air intake louver slats (instanced/grouped)
  for (let i = -5; i <= 5; i += 1) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.42), darkThroatMat);
    fin.position.set(i * 0.22, 0.87, -0.04);
    group.add(fin);
  }

  // 8. Digital temperature LED panel on front fascia
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTex });
  const ledScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.18), ledMat);
  ledScreen.position.set(0.84, 0.34, 0.475);
  group.add(ledScreen);

  // 9. Copper refrigerant piping stubs emerging from side
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.38, 0.22, -0.22),
    new THREE.Vector3(-1.68, 0.22, -0.22),
    new THREE.Vector3(-1.76, 0.02, -0.22),
  ]);
  const copperPipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 14, 0.04, 12, false), copperMat);
  group.add(copperPipe);

  return group;
}

function buildCctvModel(bumpMap: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();

  const housingMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.12,
  });
  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.85,
    bumpMap,
    bumpScale: 0.004,
  });
  const darkBezelMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.72,
    metalness: 0.2,
  });
  const blueTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.28,
    metalness: 0.5,
  });
  const redStatusMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const irLedMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1f4d,
    roughness: 0.05,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  // 1. Circular mounting plate
  const mountPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.09, 28), housingMat);
  mountPlate.rotation.x = Math.PI / 2;
  mountPlate.position.set(0, 0.25, -1.25);
  mountPlate.castShadow = true;
  group.add(mountPlate);

  // 2. Corner mounting bolts (4 parts)
  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.05, 8);
  const boltAngles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  boltAngles.forEach((angle) => {
    const bolt = new THREE.Mesh(boltGeo, alloyMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(angle) * 0.36, 0.25 + Math.sin(angle) * 0.36, -1.19);
    group.add(bolt);
  });

  // 3. Articulated swivel arm & ball joint
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.65, 20), alloyMat);
  arm.rotation.x = Math.PI / 2;
  arm.position.set(0, 0.25, -0.92);
  group.add(arm);

  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), alloyMat);
  joint.position.set(0, 0.25, -0.56);
  group.add(joint);

  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 16), alloyMat);
  riser.rotation.x = -0.35;
  riser.position.set(0, 0.4, -0.45);
  group.add(riser);

  // 4. Camera main cylindrical housing
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.4, 1.18, 32), housingMat);
  barrel.rotation.x = Math.PI / 2 + 0.1;
  barrel.position.set(0, 0.52, 0.15);
  barrel.castShadow = true;
  group.add(barrel);

  // 5. Blue precision collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.032, 12, 32), blueTrimMat);
  collar.position.set(0, 0.49, 0.44);
  collar.rotation.x = 0.1;
  group.add(collar);

  // 6. Extended weatherproof sunshield visor hood
  const hoodGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.85, 28, 1, true, -Math.PI * 0.62, Math.PI * 1.24);
  const hood = new THREE.Mesh(hoodGeo, housingMat);
  hood.rotation.x = Math.PI / 2 + 0.1;
  hood.rotation.z = Math.PI;
  hood.position.set(0, 0.55, 0.42);
  hood.castShadow = true;
  group.add(hood);

  // 7. Recessed matte-black front lens bezel
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.08, 28), darkBezelMat);
  bezel.rotation.x = Math.PI / 2 + 0.1;
  bezel.position.set(0, 0.47, 0.72);
  group.add(bezel);

  // 8. Multi-element convex optical lens
  const lensOuter = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.45), lensGlassMat);
  lensOuter.rotation.x = Math.PI / 2 + 0.1;
  lensOuter.position.set(0, 0.46, 0.72);
  group.add(lensOuter);

  // 9. Ring of 12 IR night-vision emitters
  const irGeo = new THREE.SphereGeometry(0.025, 10, 10);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const ir = new THREE.Mesh(irGeo, irLedMat);
    ir.position.set(Math.cos(a) * 0.27, 0.465 + Math.sin(a) * 0.27, 0.76);
    group.add(ir);
  }

  // 10. Red active status indicator on side
  const statusDot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12), redStatusMat);
  statusDot.rotation.z = Math.PI / 2;
  statusDot.position.set(0.41, 0.5, 0.25);
  group.add(statusDot);

  // 11. Coaxial + Power pigtail cable curve
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.42, -0.4),
    new THREE.Vector3(0.24, 0.18, -0.7),
    new THREE.Vector3(0.18, -0.08, -1.05),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 14, 0.028, 10, false), darkBezelMat);
  group.add(cable);

  return group;
}

export function Hardware3DShowcase({ onAddToCart }: Hardware3DShowcaseProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeModel, setActiveModel] = useState<ProductCategory>('AC');
  const [viewAngle, setViewAngle] = useState<ViewAngle>('threeQuarter');
  const [resetTick, setResetTick] = useState(0);

  const activeModelRef = useRef<ProductCategory>(activeModel);
  const desiredCameraRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; animating: boolean }>({
    pos: new THREE.Vector3(...VIEW_TARGETS.threeQuarter.pos),
    target: new THREE.Vector3(...VIEW_TARGETS.threeQuarter.target),
    animating: false,
  });
  const requestRenderRef = useRef<() => void>(() => {});

  const featuredProduct =
    activeModel === 'AC'
      ? PRODUCTS[1] // Breeze 1.5 Ton Inverter Split AC
      : PRODUCTS[4]; // Outdoor Bullet CCTV Camera

  useEffect(() => {
    activeModelRef.current = activeModel;
    requestRenderRef.current();
  }, [activeModel]);

  useEffect(() => {
    const preset = VIEW_TARGETS[viewAngle];
    desiredCameraRef.current.pos.set(...preset.pos);
    desiredCameraRef.current.target.set(...preset.target);
    desiredCameraRef.current.animating = true;
    requestRenderRef.current();
  }, [viewAngle, resetTick]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09193d);
    scene.fog = new THREE.Fog(0x09193d, 7, 16);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.set(...VIEW_TARGETS.threeQuarter.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio environment map for PBR reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Lighting rig: warm key + cool blue/red fill & rim contrast
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x7f1d1d, 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5eb, 2.2);
    keyLight.position.set(3.5, 5.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.5;
    keyLight.shadow.camera.right = 2.5;
    keyLight.shadow.camera.top = 2.5;
    keyLight.shadow.camera.bottom = -2.5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const redRimLight = new THREE.DirectionalLight(0xef4444, 1.3);
    redRimLight.position.set(-4, 2.2, -3);
    scene.add(redRimLight);

    const blueRimLight = new THREE.DirectionalLight(0x3b82f6, 1.1);
    blueRimLight.position.set(3.5, 1.2, -3.5);
    scene.add(blueRimLight);

    // Grounded 3D turntable pedestal + contact shadow plane
    const pedestalGroup = new THREE.Group();
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.9, 0.16, 48),
      new THREE.MeshStandardMaterial({ color: 0x0f2554, roughness: 0.45, metalness: 0.35 }),
    );
    baseDisc.position.y = -0.58;
    baseDisc.receiveShadow = true;
    pedestalGroup.add(baseDisc);

    const redRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.82, 0.025, 10, 48),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.55,
        roughness: 0.3,
      }),
    );
    redRing.rotation.x = Math.PI / 2;
    redRing.position.y = -0.5;
    pedestalGroup.add(redRing);

    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.55, 36),
      new THREE.MeshBasicMaterial({
        color: 0x040917,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.49;
    pedestalGroup.add(contactShadow);
    scene.add(pedestalGroup);

    // Build procedural textures & models
    const bumpTex = createBrushedMetalBump();
    const ledTex = createLedDisplayTexture();
    const acModel = buildSplitAcModel(bumpTex, ledTex);
    const cctvModel = buildCctvModel(bumpTex);
    cctvModel.visible = activeModelRef.current === 'CCTV';
    acModel.visible = activeModelRef.current === 'AC';
    scene.add(acModel);
    scene.add(cctvModel);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.6;
    controls.maxDistance = 6.2;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.target.set(...VIEW_TARGETS.threeQuarter.target);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(done: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(done, 40);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(done, 40);
      }
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;
        renderDirty = false;

        acModel.visible = activeModelRef.current === 'AC';
        cctvModel.visible = activeModelRef.current === 'CCTV';

        if (desiredCameraRef.current.animating) {
          const alpha = 1 - Math.exp(-7 * dt);
          camera.position.lerp(desiredCameraRef.current.pos, alpha);
          controls.target.lerp(desiredCameraRef.current.target, alpha);
          if (
            camera.position.distanceTo(desiredCameraRef.current.pos) < 0.02 &&
            controls.target.distanceTo(desiredCameraRef.current.target) < 0.02
          ) {
            camera.position.copy(desiredCameraRef.current.pos);
            controls.target.copy(desiredCameraRef.current.target);
            desiredCameraRef.current.animating = false;
          } else {
            renderDirty = true;
          }
        }

        const needsDamping = controls.update();
        if (needsDamping) {
          renderDirty = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      desiredCameraRef.current.animating = false;
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    // Initial render
    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      bumpTex.dispose();
      ledTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section
      id="studio-3d"
      aria-label="Interactive 3D hardware studio"
      className="py-14 sm:py-18 bg-[linear-gradient(145deg,#0B1F4A_0%,#241236_55%,#5C0E20_100%)] border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-[0.06em] text-[#FCA5A5] mb-2">
              Interactive 3D Hardware Preview
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              Inspect our AC &amp; CCTV units in 3D
            </h2>
          </div>

          <p className="text-sm text-[#DBEAFE] max-w-md">
            Drag to rotate 360°, scroll to zoom, or switch angles below to inspect unit depth, mounting profile, and enclosure design.
          </p>
        </div>

        {/* Dedicated 3D Canvas Shell with Bottom Dock */}
        <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-[#09193D] card-depth-shadow">
          <div
            ref={mountRef}
            data-testid="hardware-3d-canvas"
            className="w-full h-[360px] sm:h-[440px] cursor-grab active:cursor-grabbing"
          />

          {/* Top-left compact non-blocking spec readout (solid rgba, zero backdrop-blur) */}
          <div className="pointer-events-none absolute top-4 left-4 rounded-xl bg-[#071430]/90 border border-white/15 px-4 py-2.5 text-white">
            <p className="text-xs font-semibold text-[#93C5FD]">
              {activeModel === 'AC' ? '3D Split Inverter Unit' : '3D Outdoor Bullet Camera'}
            </p>
            <p className="font-[family-name:var(--font-mono)] tabular-nums text-sm font-bold text-white">
              {featuredProduct.name} · {formatINR(featuredProduct.startingPrice)}
            </p>
          </div>

          {/* Unified Bottom Control Dock */}
          <div className="border-t border-white/15 bg-[#071430] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Select 3D hardware model"
                className="inline-flex items-center p-1 rounded-lg bg-[#0F2554] border border-white/10"
              >
                <button
                  type="button"
                  onClick={() => setActiveModel('AC')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    activeModel === 'AC'
                      ? 'bg-[#DC2626] text-white'
                      : 'text-[#DBEAFE] hover:text-white'
                  }`}
                >
                  <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Split AC 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModel('CCTV')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    activeModel === 'CCTV'
                      ? 'bg-[#DC2626] text-white'
                      : 'text-[#DBEAFE] hover:text-white'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>CCTV 3D</span>
                </button>
              </div>

              <div
                role="group"
                aria-label="3D camera view angle"
                className="inline-flex items-center p-1 rounded-lg bg-[#0F2554] border border-white/10"
              >
                {(
                  [
                    { id: 'threeQuarter', label: '3/4 View' },
                    { id: 'front', label: 'Front' },
                    { id: 'side', label: 'Side' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setViewAngle(preset.id);
                      setResetTick((n) => n + 1);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      viewAngle === preset.id
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#DBEAFE] hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setViewAngle('threeQuarter');
                  setResetTick((n) => n + 1);
                }}
                aria-label="Reset 3D camera angle"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F2554] border border-white/10 text-xs font-semibold text-[#DBEAFE] hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onAddToCart(featuredProduct)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Add {activeModel === 'AC' ? '1.5 Ton AC' : 'Bullet CCTV'} to Cart</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
