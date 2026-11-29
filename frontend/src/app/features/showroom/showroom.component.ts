import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewChecked,
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Product } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { environment } from '../../../environments/environment';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
import { LangLinkPipe } from '../../shared/pipes/lang-link.pipe';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { VndPipe } from '../../shared/pipes/vnd.pipe';

interface ShowroomItem {
  product: Product;
  group: THREE.Group;
  card: THREE.Mesh;
  baseY: number;
  phase: number;
}

/**
 * Phong trung bay 3D: gia treo + ao mau + vong neon + the san pham that (bam de xem).
 * Mo hinh dung hoan toan tu code (khong can file GLB): phong gian trien lam tu hinh hoc co ban.
 */
@Component({
  selector: 'app-showroom',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatCardModule, LoadingComponent, EmptyStateComponent, TranslatePipe, LangLinkPipe, VndPipe],
  templateUrl: './showroom.component.html',
  styleUrl: './showroom.component.scss',
})
export class ShowroomComponent implements AfterViewInit, AfterViewChecked, OnDestroy {
  @ViewChild('stage', { static: false }) private readonly stage?: ElementRef<HTMLElement>;

  private readonly productsApi = inject(ProductService);
  private readonly zone = inject(NgZone);
  private readonly platformId = inject(PLATFORM_ID);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly ready = signal(false);
  readonly selected = signal<Product | null>(null);

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private controls: OrbitControls | null = null;
  private rafId = 0;
  private clock = new THREE.Clock();
  private readonly disposables: { dispose(): void }[] = [];
  private readonly clickables: THREE.Object3D[] = [];
  private readonly items: ShowroomItem[] = [];
  private dust: THREE.Points | null = null;
  private hovered: THREE.Object3D | null = null;
  private lastHoverCheck = 0;
  private downX = 0;
  private downY = 0;
  private resizeHandler: (() => void) | null = null;

  private pendingProducts: Product[] | null = null;

  constructor() {
    this.productsApi.featured(8).subscribe({
      next: (page) => {
        this.loading.set(false);
        if (page.data.length === 0) {
          this.error.set('No products to display yet.');
          return;
        }
        this.pendingProducts = page.data.slice(0, 8);
        this.tryBuild();
      },
      error: () => {
        this.error.set('Could not load products.');
        this.loading.set(false);
      },
    });
  }

  ngAfterViewInit(): void {
    // Canvas chi khoi tao o browser (SSR khong co WebGL).
    if (!isPlatformBrowser(this.platformId)) return;
    this.tryBuild();
  }

  ngAfterViewChecked(): void {
    // Du phong: du lieu ve truoc khi khung canvas duoc ve thi thu lai o day.
    this.tryBuild();
  }

  /** Dung scene khi vua co san pham vua co container canvas. */
  private tryBuild(): void {
    if (!this.pendingProducts || this.scene || !this.stage?.nativeElement) return;
    if (!isPlatformBrowser(this.platformId)) return;
    const list = this.pendingProducts;
    this.pendingProducts = null;
    try {
      this.buildScene(list);
      this.ready.set(true);
    } catch {
      this.error.set('3D is not available on this device.');
    }
  }

  private track<T extends { dispose(): void }>(resource: T): T {
    this.disposables.push(resource);
    return resource;
  }

  private buildScene(products: Product[]): void {
    const host = this.stage?.nativeElement;
    if (!host) return;
    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    host.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07070d);
    scene.fog = new THREE.FogExp2(0x07070d, 0.045);
    this.scene = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.4, 8.5);
    this.camera = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.6, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 14;
    controls.minPolarAngle = 0.9;
    controls.maxPolarAngle = 1.5;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;
    this.controls = controls;

    // Anh sang: ambient + spot trang tu tren + diem tim/neon.
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.SpotLight(0xffffff, 60, 30, Math.PI / 5, 0.6, 2);
    key.position.set(4, 8, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 4;
    key.shadow.bias = -0.0001;
    scene.add(key);
    key.target.position.set(0, 1, 0);
    scene.add(key.target);
    const rim = new THREE.PointLight(0xa855f7, 40, 25, 2);
    rim.position.set(-3.5, 3.2, -4);
    scene.add(rim);
    const fill = new THREE.PointLight(0x67e8f9, 12, 20, 2);
    fill.position.set(3.5, 1.2, 4);
    scene.add(fill);

    // San toi + quong sang duoi gia treo.
    const floor = new THREE.Mesh(
      this.track(new THREE.CircleGeometry(14, 64)),
      this.track(
        new THREE.MeshStandardMaterial({ color: 0x0b0b12, roughness: 0.4, metalness: 0.6 }),
      ),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    scene.add(this.makeGlowDisc());

    // Vong neon tim sau gia treo.
    const ring = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(2.6, 0.07, 24, 128)),
      this.track(new THREE.MeshBasicMaterial({ color: 0xc084fc })),
    );
    ring.position.set(0, 2.5, -3.4);
    scene.add(ring);

    this.buildRack(scene);
    this.buildGarments(scene);
    this.buildProducts(scene, products);
    this.buildDust(scene);
    this.bindInteraction(renderer);
    this.startLoop();
  }

  /** Dia sang hinh tron duoi trung tam (canvas texture, khong ton draw call phu). */
  private makeGlowDisc(): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
      gradient.addColorStop(0, 'rgba(168, 85, 247, 0.55)');
      gradient.addColorStop(0.5, 'rgba(168, 85, 247, 0.16)');
      gradient.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 256);
    }
    const texture = this.track(new THREE.CanvasTexture(canvas));
    const disc = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(9, 9)),
      this.track(
        new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
      ),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.01;
    return disc;
  }

  private metal(): THREE.MeshStandardMaterial {
    return this.track(
      new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: 0.25, metalness: 0.9 }),
    );
  }

  private bar(
    from: THREE.Vector3,
    to: THREE.Vector3,
    radius: number,
  ): THREE.Mesh {
    const direction = new THREE.Vector3().subVectors(to, from);
    const length = direction.length();
    const mesh = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(radius, radius, length, 20)),
      this.metal(),
    );
    mesh.position.copy(from).addScaledVector(direction, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    mesh.castShadow = true;
    return mesh;
  }

  /** Gia treo: 2 cot + thanh ngang + chan de. */
  private buildRack(scene: THREE.Scene): void {
    const rack = new THREE.Group();
    const topY = 2.2;
    rack.add(this.bar(new THREE.Vector3(-1.5, 0, 0.5), new THREE.Vector3(-1.5, topY, 0.5), 0.035));
    rack.add(this.bar(new THREE.Vector3(1.5, 0, 0.5), new THREE.Vector3(1.5, topY, 0.5), 0.035));
    rack.add(this.bar(new THREE.Vector3(-1.62, topY, 0.5), new THREE.Vector3(1.62, topY, 0.5), 0.03));
    for (const x of [-1.5, 1.5]) {
      for (const z of [0.1, 0.9]) {
        rack.add(this.bar(new THREE.Vector3(x, 0.06, 0.5), new THREE.Vector3(x, 0.06, z), 0.025));
      }
      const knob = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.05, 20, 20)), this.metal());
      knob.position.set(x, topY + 0.05, 0.5);
      knob.castShadow = true;
      rack.add(knob);
    }
    scene.add(rack);
  }

  /** Ao mau trang tri: hinh ao don gian dung ExtrudeGeometry, treo tren thanh. */
  private buildGarments(scene: THREE.Scene): void {
    const shape = new THREE.Shape();
    shape.moveTo(-0.09, 0);
    shape.quadraticCurveTo(0, -0.07, 0.09, 0);
    shape.lineTo(0.22, -0.03);
    shape.lineTo(0.34, -0.2);
    shape.lineTo(0.29, -0.31);
    shape.lineTo(0.2, -0.26);
    shape.lineTo(0.2, -0.72);
    shape.lineTo(-0.2, -0.72);
    shape.lineTo(-0.2, -0.26);
    shape.lineTo(-0.29, -0.31);
    shape.lineTo(-0.34, -0.2);
    shape.lineTo(-0.22, -0.03);
    shape.closePath();
    const geometry = this.track(
      new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }),
    );
    const fabrics = [0xc4b5fd, 0x7c3aed, 0x64748b, 0x94a3b8, 0xa78bfa];
    const xs = [-1.2, -0.6, 0, 0.6, 1.2];
    xs.forEach((x, i) => {
      const shirt = new THREE.Mesh(
        geometry,
        this.track(
          new THREE.MeshStandardMaterial({ color: fabrics[i % fabrics.length], roughness: 0.85, metalness: 0 }),
        ),
      );
      shirt.position.set(x - 0.0, 2.18, 0.5);
      shirt.castShadow = true;
      scene.add(shirt);
      scene.add(this.makeHanger(x));
    });
  }

  /** Moc treo don gian: vong tron + 2 thanh cheo. */
  private makeHanger(x: number): THREE.Group {
    const hanger = new THREE.Group();
    const hook = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.035, 0.008, 12, 24, Math.PI * 1.4)),
      this.metal(),
    );
    hook.position.set(x, 2.26, 0.5);
    hook.rotation.z = Math.PI * 0.05;
    hanger.add(hook);
    const left = this.bar(new THREE.Vector3(x, 2.18, 0.5), new THREE.Vector3(x - 0.2, 2.06, 0.5), 0.012);
    const right = this.bar(new THREE.Vector3(x, 2.18, 0.5), new THREE.Vector3(x + 0.2, 2.06, 0.5), 0.012);
    hanger.add(left, right);
    return hanger;
  }

  /** The san pham that noi 2 ben: anh that + bang ten/gia ve bang canvas. */
  private buildProducts(scene: THREE.Scene, products: Product[]): void {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    products.forEach((product, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const rank = Math.floor(i / 2);
      const group = new THREE.Group();
      const x = side * (2.5 + rank * 1.15);
      const baseY = 1.55 - (rank % 2) * 0.12;
      group.position.set(x, baseY, 0.4 - rank * 0.4);
      group.rotation.y = side * -0.22;

      const back = new THREE.Mesh(
        this.track(new THREE.PlaneGeometry(0.98, 1.32)),
        this.track(
          new THREE.MeshStandardMaterial({ color: 0x1b2336, roughness: 0.5, metalness: 0.3 }),
        ),
      );
      back.position.z = -0.012;
      group.add(back);

      const faceMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x2b3652, roughness: 0.7, metalness: 0.1 }),
      );
      const card = new THREE.Mesh(this.track(new THREE.PlaneGeometry(0.9, 1.05)), faceMat);
      card.position.set(0, 0.1, 0);
      card.castShadow = true;
      card.userData['product'] = product;
      group.add(card);
      this.clickables.push(card);

      const src = product.image || product.images?.[0];
      if (src) {
        const proxied = `${environment.apiBaseUrl}/products/image-proxy?url=${encodeURIComponent(src)}`;
        loader.load(
          proxied,
          (texture) => {
            texture.colorSpace = THREE.SRGBColorSpace;
            this.coverFit(texture);
            faceMat.map = texture;
            faceMat.color.set(0xffffff);
            faceMat.needsUpdate = true;
          },
          undefined,
          () => this.applyFallbackFace(faceMat, product),
        );
      } else {
        this.applyFallbackFace(faceMat, product);
      }

      const label = this.makeLabel(product);
      label.position.set(0, -0.62, 0.001);
      group.add(label);

      scene.add(group);
      this.items.push({ product, group, card, baseY, phase: i * 0.9 });
    });
  }

  /** Cat anh vua khit the 3:4 (giong object-fit: cover). */
  private coverFit(texture: THREE.Texture): void {
    const image = texture.image as { width: number; height: number } | undefined;
    if (!image?.width || !image?.height) return;
    const target = 0.9 / 1.05;
    const source = image.width / image.height;
    if (source > target) {
      texture.repeat.set(target / source, 1);
      texture.offset.set((1 - target / source) / 2, 0);
    } else {
      texture.repeat.set(1, source / target);
      texture.offset.set(0, (1 - source / target) / 2);
    }
  }

  /** Mat the du phong khi anh loi: nen + ten + gia ve san. */
  private applyFallbackFace(faceMat: THREE.MeshStandardMaterial, product: Product): void {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 512, 600);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 6;
      ctx.strokeRect(12, 12, 488, 576);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 44px "Fira Sans", sans-serif';
      ctx.textAlign = 'center';
      const words = product.name.split(' ');
      const lines: string[] = [];
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > 440 && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
        if (lines.length === 3) break;
      }
      if (line && lines.length < 4) lines.push(line);
      lines.slice(0, 4).forEach((text, i) => ctx.fillText(text, 256, 250 + i * 52, 460));
      ctx.fillStyle = '#22c55e';
      ctx.font = '700 52px "Fira Code", monospace';
      ctx.fillText(this.formatPrice(product.price), 256, 520, 480);
    }
    const texture = this.track(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    faceMat.map = texture;
    faceMat.color.set(0xffffff);
    faceMat.needsUpdate = true;
  }

  /** Bang ten + gia duoi the, ve bang canvas 2D. */
  private makeLabel(product: Product): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 40px "Fira Sans", sans-serif';
      ctx.textAlign = 'center';
      const name = product.name.length > 26 ? `${product.name.slice(0, 26)}…` : product.name;
      ctx.fillText(name, 256, 52, 480);
      ctx.fillStyle = '#22c55e';
      ctx.font = '700 44px "Fira Code", monospace';
      const price = this.formatPrice(product.price);
      ctx.fillText(price, 256, 104, 480);
    }
    const texture = this.track(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(0.9, 0.225)),
      this.track(new THREE.MeshBasicMaterial({ map: texture, transparent: true })),
    );
    return label;
  }

  private formatPrice(value: number): string {
    try {
      return new Intl.NumberFormat('vi-VN').format(Number(value)) + ' ₫';
    } catch {
      return `${value}`;
    }
  }

  /** Bui phat sang bay lo lung. */
  private buildDust(scene: THREE.Scene): void {
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 1] = Math.random() * 5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
    }
    const geometry = this.track(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = this.track(
      new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.025, transparent: true, opacity: 0.6, depthWrite: false }),
    );
    this.dust = new THREE.Points(geometry, material);
    scene.add(this.dust);
  }

  /** Click (khong keo) thi chon the; hover thi doi con tro. */
  private bindInteraction(renderer: THREE.WebGLRenderer): void {
    const canvas = renderer.domElement;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const pick = (event: PointerEvent): THREE.Object3D | null => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, this.camera as THREE.PerspectiveCamera);
      const hits = raycaster.intersectObjects(this.clickables, false);
      return hits.length > 0 ? hits[0].object : null;
    };

    const onDown = (event: PointerEvent): void => {
      this.downX = event.clientX;
      this.downY = event.clientY;
    };
    const onUp = (event: PointerEvent): void => {
      const moved = Math.hypot(event.clientX - this.downX, event.clientY - this.downY);
      if (moved > 6) return; // keo xoay, khong phai bam chon
      const hit = pick(event);
      if (hit?.userData['product']) {
        this.zone.run(() => this.selected.set(hit.userData['product'] as Product));
      } else {
        this.zone.run(() => this.selected.set(null));
      }
    };
    const onMove = (event: PointerEvent): void => {
      const now = Date.now();
      if (now - this.lastHoverCheck < 60) return;
      this.lastHoverCheck = now;
      const hit = pick(event);
      this.hovered = hit;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointermove', onMove);
    canvas.style.cursor = 'grab';
    this.resizeHandler = () => this.onResize();
    window.addEventListener('resize', this.resizeHandler);
  }

  private onResize(): void {
    const host = this.stage?.nativeElement;
    if (!host || !this.renderer || !this.camera) return;
    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
  }

  private startLoop(): void {
    this.zone.runOutsideAngular(() => {
      const tick = (): void => {
        this.rafId = requestAnimationFrame(tick);
        const elapsed = this.clock.getElapsedTime();
        for (const item of this.items) {
          item.group.position.y = item.baseY + Math.sin(elapsed * 0.9 + item.phase) * 0.05;
        }
        if (this.dust) {
          this.dust.rotation.y = elapsed * 0.02;
          this.dust.position.y = Math.sin(elapsed * 0.25) * 0.15;
        }
        this.controls?.update();
        if (this.renderer && this.scene && this.camera) {
          this.renderer.render(this.scene, this.camera);
        }
      };
      tick();
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.rafId);
    if (this.resizeHandler) window.removeEventListener('resize', this.resizeHandler);
    this.controls?.dispose();
    for (const resource of this.disposables) {
      try {
        resource.dispose();
      } catch {
        // bo qua loi dispose don le
      }
    }
    this.disposables.length = 0;
    this.clickables.length = 0;
    this.items.length = 0;
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    }
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.dust = null;
  }
}
