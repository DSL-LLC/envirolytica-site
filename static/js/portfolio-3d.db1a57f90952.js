// Higher-fidelity three.js hero background: wireframe terrain
(function () {
  if (typeof THREE === 'undefined') return;
  var container = document.createElement('div');
  container.id = 'hero-3d';
  var hero = document.querySelector('.hero-inner');
  if (!hero) return;
  // Insert the WebGL container behind the hero content
  hero.insertBefore(container, hero.firstChild);

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setClearColor(0x000000, 0); // transparent background
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  camera.position.set(0, 40, 120);
  camera.lookAt(0, 0, 0);

  // subtle ambient, no bright lights required for wireframe
  var ambient = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambient);

  // create a plane geometry and convert to wireframe via LineSegments
  var cols = 160, rows = 32; // density - tune for performance
  var width = 220, depth = 80;
  var geometry = new THREE.PlaneGeometry(width, depth, cols, rows);
  geometry.rotateX(-Math.PI / 2);

  // store original positions for displacement
  var pos = geometry.attributes.position;
  var basePositions = new Float32Array(pos.array.length);
  for (var i = 0; i < pos.array.length; i++) basePositions[i] = pos.array[i];

  // wireframe material
  var material = new THREE.LineBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.09 });
  var wire = new THREE.LineSegments(new THREE.WireframeGeometry(geometry), material);
  wire.rotation.x = 0.0;
  wire.position.y = -8;
  scene.add(wire);

  // add subtle second layer with slightly different color/depth
  var material2 = new THREE.LineBasicMaterial({ color: 0x7fe9a7, transparent: true, opacity: 0.06 });
  var wire2 = new THREE.LineSegments(new THREE.WireframeGeometry(geometry), material2);
  wire2.position.y = -12;
  scene.add(wire2);

  var time = 0;

  function resize() {
    var w = container.clientWidth || container.offsetWidth || 600;
    var h = container.clientHeight || container.offsetHeight || 240;
    renderer.setSize(w, h);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function animate(t) {
    if (reduce) {
      // static pose: small one-off displacement
      displace(0.23);
      renderer.render(scene, camera);
      return;
    }
    time = t * 0.001;
    displace(time);
    // small slow rotation/perspective motion
    wire.rotation.z = Math.sin(time * 0.03) * 0.02;
    wire2.rotation.z = Math.sin(time * 0.027 + 0.8) * 0.018;
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  // simple layered sine-based displacement (cheap alternative to noise)
  function displace(t) {
    var stride = 3; // xyz per vertex
    for (var i = 0; i < pos.count; i++) {
      var ix = i * stride;
      var x = basePositions[ix];
      var z = basePositions[ix + 2];
      // combine multiple sines for pseudo-noise
      var v = Math.sin(x * 0.04 + t * 0.9) * 2.4 + Math.sin((x + z) * 0.02 + t * 0.6) * 1.6 + Math.sin(z * 0.1 + t * 1.1) * 0.8;
      // stronger in center
      var centerFactor = 1 - Math.abs(x) / (width * 0.55);
      centerFactor = Math.max(0.25, centerFactor);
      pos.array[ix + 1] = basePositions[ix + 1] + v * centerFactor;
    }
    pos.needsUpdate = true;
  }

  // adjust container size to match hero area
  function fitContainer() {
    var heroSection = document.querySelector('.rh-hero');
    if (!heroSection) return;
    // make container fill the hero area
    container.style.position = 'absolute';
    container.style.left = '0';
    container.style.top = '0';
    container.style.width = '100%';
    container.style.height = '100%';
    container.style.zIndex = '0';
    container.style.pointerEvents = 'none';
    // ensure the hero-inner is positioned relative and above
    var inner = document.querySelector('.hero-inner');
    if (inner) inner.style.position = 'relative';
    resize();
  }

  // init
  fitContainer();
  window.addEventListener('resize', function () { fitContainer(); resize(); });
  // If reduced motion, render a static frame; else animate
  requestAnimationFrame(animate);

})();
