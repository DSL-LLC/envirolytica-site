document.addEventListener('DOMContentLoaded', function () {
  function drawSparkline(canvas, data) {
    if (!canvas || !data) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    var nums = data.split(',').map(function (s) { return parseFloat(s); }).filter(function (n) { return !isNaN(n); });
    if (nums.length === 0) return;
    var min = Math.min.apply(null, nums);
    var max = Math.max.apply(null, nums);
    var range = max - min || 1;

    var chartType = canvas.getAttribute('data-chart') || 'line';
    // Try to derive axis/label styling from the "Pipelines & infrastructure" title and its descriptive text
    function deriveLabelStyle() {
      var colorFallback = 'rgba(255,255,255,0.9)';
      var fontFallback = '11px Inter, sans-serif';
      var labelColor = colorFallback;
      var labelFont = fontFallback;
      try {
        // Find the title element by text content
        var titleEls = document.querySelectorAll('*');
        var targetTitleEl = null;
        for (var i = 0; i < titleEls.length; i++) {
          var t = titleEls[i].textContent || '';
          if (t.trim() === 'Pipelines & infrastructure') { targetTitleEl = titleEls[i]; break; }
        }
        if (targetTitleEl) {
          var csTitle = getComputedStyle(targetTitleEl);
          if (csTitle && csTitle.color) labelColor = csTitle.color;
        }
        // Find the descriptive paragraph by text content
        var descEls = document.querySelectorAll('*');
        for (var j = 0; j < descEls.length; j++) {
          var d = descEls[j].textContent || '';
          if (d.indexOf('Reliable data pipelines, ETL, and automation') !== -1) {
            var csDesc = getComputedStyle(descEls[j]);
            if (csDesc && csDesc.fontSize && csDesc.fontFamily) {
              labelFont = csDesc.fontSize + ' ' + csDesc.fontFamily;
            }
            break;
          }
        }
      } catch (e) {
        // Ignore and use fallbacks
      }
      return { color: labelColor, font: labelFont };
    }
    if (chartType === 'clusters') {
      // Generate synthetic 2D cluster scatter plot resembling the reference image:
      // 3 distinct, well-separated clusters with many points, no connecting lines.
      var k = 3; // fixed to 3 clusters like reference
      var totalPoints = 80; // generate many points for dense clusters
      
      var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#00d084';
      var accent2 = getComputedStyle(document.documentElement).getPropertyValue('--accent-2') || '#26e39a';
      var muted = getComputedStyle(document.documentElement).getPropertyValue('--muted') || '#94a3b8';
      
      // Use red, green, blue palette similar to reference image instead of all greens
      var colors = ['rgba(239,83,80,0.85)', 'rgba(102,187,106,0.85)', 'rgba(66,165,245,0.85)'];

      var pad = 10;
      var usableW = Math.max(20, w - pad * 2);
      var usableH = Math.max(20, h - pad * 2);
      
      // Position 3 cluster centers with good separation (matching reference layout)
      var clusterCenters = [
        {x: 0.25, y: 0.65}, // bottom-left (red/pink cluster)
        {x: 0.72, y: 0.62}, // bottom-right (blue cluster)
        {x: 0.48, y: 0.28}  // top-center (green cluster)
      ];

      var ptsByCluster = [[], [], []];
      
      // Generate synthetic points using deterministic pseudo-random with Gaussian-like spread
      function pseudoGaussian(seed) {
        // Box-Muller-ish approximation using multiple uniform samples
        var u1 = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
        var u2 = Math.abs(Math.sin(seed * 78.233) * 43758.5453) % 1;
        var u3 = Math.abs(Math.sin(seed * 45.164) * 43758.5453) % 1;
        return (u1 + u2 + u3 - 1.5); // approximate normal(-0.5 to 0.5 range)
      }
      
      for (var idx = 0; idx < totalPoints; idx++) {
        var cluster = idx % k; // distribute points evenly across clusters
        var center = clusterCenters[cluster];
        
        // Generate Gaussian-like spread around cluster center
        var rx = pseudoGaussian(idx * 2.7182 + cluster * 3.1415);
        var ry = pseudoGaussian(idx * 1.4142 + cluster * 2.7183);
        
        var spread = 0.08; // cluster tightness matching reference
        var px = pad + (center.x + rx * spread) * usableW;
        var py = pad + (center.y + ry * spread) * usableH;
        
        // Clamp to canvas bounds
        px = Math.max(pad, Math.min(w - pad, px));
        py = Math.max(pad, Math.min(h - pad, py));
        
        ptsByCluster[cluster].push({ x: px, y: py, cluster: cluster });
      }

      // Axis labels (centered). Use grey color similar to Data Engineering and font 11
      var axisStyle = deriveLabelStyle();
      ctx.fillStyle = axisStyle.color;
      ctx.globalAlpha = 1;
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      // Center X label
      ctx.fillText('P.C. 1', Math.floor(w / 2), h - 2);
      // Center Y label (rotated) — avoid clipping by using left padding and centering
      ctx.save();
      ctx.translate(pad - 2, Math.floor(h / 2));
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P.C. 2', 0, 0);
      ctx.restore();

      // Light grey guide lines matching axis label color (crosshair at center)
      ctx.strokeStyle = axisStyle.color;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1;
      ctx.beginPath();
      // Vertical center line
      ctx.moveTo(pad + usableW / 2, pad);
      ctx.lineTo(pad + usableW / 2, h - pad);
      // Horizontal center line
      ctx.moveTo(pad, pad + usableH / 2);
      ctx.lineTo(w - pad, pad + usableH / 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Draw only scatter points (no connecting lines or hulls)
      for (var cl = 0; cl < k; cl++) {
        var pts = ptsByCluster[cl] || [];
        for (var q = 0; q < pts.length; q++) {
          var p = pts[q];
          ctx.beginPath();
          ctx.fillStyle = colors[cl];
          ctx.globalAlpha = 0.75;
          ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      // Add segment labels near clusters: Entry (red), Mid-Level (blue), Luxury (green)
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      // Helper to map center to canvas coords
      function centerToCanvas(c){
        return {
          x: pad + c.x * usableW,
          y: pad + c.y * usableH
        };
      }
      var redC = centerToCanvas(clusterCenters[0]);
      var blueC = centerToCanvas(clusterCenters[1]);
      var greenC = centerToCanvas(clusterCenters[2]);
      // Position offsets: above red, above blue, slightly below green
      // Match label color to cluster color
      ctx.fillStyle = colors[0];
      ctx.fillText('Economy', redC.x, Math.max(pad, redC.y - 12));
      // Luxury should match green cluster (index 2) and be above points
      ctx.fillStyle = colors[2];
      ctx.fillText('Luxury', greenC.x, Math.max(pad, greenC.y - 12));
      // Mid-Level should match blue cluster (index 1) and be above points
      ctx.fillStyle = colors[1];
      ctx.fillText('Mid-Level', blueC.x, Math.max(pad, blueC.y - 12));
      return;
    }

    if (chartType === 'sentiment') {
      // Sentiment-style diverging bars: positive above midline (green), negative below (red)
      // Data format options:
      // - "pos|neg;pos|neg;..." for categories
      // - If plain numbers provided, generate synthetic sentiment pairs
      var items = [];
      if ((data.indexOf('|') !== -1) || (data.indexOf(';') !== -1)) {
        var cats = data.split(';');
        for (var ci = 0; ci < cats.length && items.length < 5; ci++) {
          var parts = cats[ci].split('|');
          var p = parseFloat(parts[0]);
          var n = parseFloat(parts[1]);
          if (!isNaN(p) && !isNaN(n)) items.push({pos: p, neg: n});
        }
      }
      // If insufficient data provided, synthesize exactly 4 categories with requested strengths
      if (items.length < 4) {
        // Strength pools - reduced to 4 bars
        var negPool = [40, 24, 75, 29];
        var posPool = [68, 98, 50, 74];
        // Mix & match: permute pools deterministically so positives/negatives vary per bar
        function permute(arr, seed){
          var a = arr.slice();
          for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor((Math.abs(Math.sin(seed * (i+1) * 1.73)) % 1) * (i + 1));
            var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
          }
          return a;
        }
        var negStrengths = permute(negPool, 2.71828);
        var posStrengths = permute(posPool, 3.14159);
        // Order bars like a mountain: tails at ends, largest in center
        var orderIdx = [3, 1, 0, 2]; // reorder indices for 4 bars
        for (var si = 0; si < 4; si++) {
          var posVal = posStrengths[orderIdx[si]];
          var negVal = negStrengths[orderIdx[si]];
          // clamp to [0,100]
          posVal = Math.max(0, Math.min(100, posVal));
          negVal = Math.max(0, Math.min(100, negVal));
          items.push({pos: posVal, neg: negVal});
        }
      }

      var accentGreen = getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#00d084';
      var red = 'rgba(255,70,70,0.85)';
      var greenFill = 'rgba(0,208,132,0.25)';
      var redFill = 'rgba(255,70,70,0.25)';
      var axisColor = 'rgba(255,255,255,0.15)';

      // layout
      var leftPad = 6, rightPad = 6, topPad = 6, bottomPad = 12;
      var usableW = Math.max(10, w - leftPad - rightPad);
      var usableH = Math.max(10, h - topPad - bottomPad);
      var midY = topPad + Math.floor(usableH / 2);
      // Reserve space to the right for icons without changing canvas width
      var gap = 8;
      var reserveRight = Math.max(18, Math.floor(usableW * 0.18));
      var totalGaps = (items.length - 1) * gap;
      var barW = Math.max(6, Math.floor((usableW - reserveRight - totalGaps) / items.length));

      // Remove 0/100 labels as requested

      // draw diverging bars per category
      for (var bi = 0; bi < items.length; bi++) {
        var item = items[bi];
        var x = leftPad + bi * (barW + gap);
        var ph = Math.round((item.pos / 100) * (usableH / 2));
        var nh = Math.round((item.neg / 100) * (usableH / 2));

        // positive above midline (green)
        ctx.fillStyle = greenFill;
        ctx.fillRect(x, midY - ph, barW, ph);
        ctx.strokeStyle = accentGreen.trim() || '#00d084';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, midY - ph, barW, ph);

        // negative below midline (red)
        ctx.fillStyle = redFill;
        ctx.fillRect(x, midY, barW, nh);
        ctx.strokeStyle = red;
        ctx.lineWidth = 1;
        ctx.strokeRect(x, midY, barW, nh);

        // percentage labels (larger font, centered) with green/red by sentiment
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'center';
        var cx = x + barW / 2;
        if (ph > 10) {
          ctx.fillStyle = accentGreen.trim() || '#00d084';
          ctx.fillText(item.pos + '%', cx, midY - ph + 12);
        }
        if (nh > 10) {
          ctx.fillStyle = red;
          ctx.fillText(item.neg + '%', cx, midY + nh - 2);
        }
      }

      // Midline removed per user request

      // X-axis labels (use derived styling from Data Engineering tile)
      var labels = ['Price','Speed','Quality','Service','Taste'];
      var axisStyle2 = deriveLabelStyle();
      ctx.fillStyle = axisStyle2.color;
      ctx.font = '11px Inter, sans-serif';
        // No rotation; keep labels centered under each bar
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        for (var li = 0; li < items.length && li < labels.length; li++) {
          var xlbl = leftPad + li * (barW + gap) + barW / 2;
          var ylbl = h - 2;
          ctx.fillText(labels[li], xlbl, ylbl);
      }

      // Draw sentiment icons to the right of the bars: green smiley (good) above midline, red sad (bad) below
      var iconRadius = 8;
      // Compute right-of-bars position: leave reserved space, then place icons comfortably
      var barsRightEdge = leftPad + items.length * barW + (items.length - 1) * gap;
      var iconX = barsRightEdge + Math.floor(reserveRight * 0.5);
      // Clamp within canvas
      if (iconX > w - rightPad - iconRadius) iconX = w - rightPad - iconRadius;
      // Green smiley
      ctx.beginPath();
      ctx.fillStyle = accentGreen.trim() || '#00d084';
      ctx.globalAlpha = 0.9;
      ctx.arc(iconX, midY - 18, iconRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // eyes
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath(); ctx.arc(iconX - 3, midY - 20, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(iconX + 3, midY - 20, 1.2, 0, Math.PI * 2); ctx.fill();
      // smile
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(iconX, midY - 18, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Red sad face
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,70,70,0.85)';
      ctx.globalAlpha = 0.9;
      ctx.arc(iconX, midY + 18, iconRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // eyes
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath(); ctx.arc(iconX - 3, midY + 16, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(iconX + 3, midY + 16, 1.2, 0, Math.PI * 2); ctx.fill();
      // frown (upside-down U / ∩ shape) — smaller and lower to avoid eyes
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      // Lower center and reduce radius so top of arc sits below eyes
      ctx.arc(iconX, midY + 25, 4.2, 0.15 * Math.PI, 0.85 * Math.PI, true);
      ctx.stroke();

      return;
    }

    // default: classic line sparkline (keeps previous behavior)
    ctx.lineWidth = 2;
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#00d084';
    ctx.beginPath();
    for (var i2 = 0; i2 < nums.length; i2++) {
      var x2 = (i2 / (nums.length - 1)) * (w - 4) + 2;
      var y2 = h - 2 - ((nums[i2] - min) / range) * (h - 4);
      if (i2 === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    // small fill under curve
    ctx.lineTo(w - 2, h - 2);
    ctx.lineTo(2, h - 2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0,208,132,0.08)';
    ctx.fill();
  }

  document.querySelectorAll('canvas.sparkline').forEach(function (c) {
    var data = c.getAttribute('data-sparkline') || '';
    if (!data) {
      // generate demo data if none provided
      var demo = [];
      for (var i=0;i<10;i++) demo.push((Math.random()*6+8).toFixed(2));
      data = demo.join(',');
    }
    drawSparkline(c, data);
  });

  // Make clicking the contact-field focus the input inside it
  document.querySelectorAll('.contact-field').forEach(function (el) {
    el.addEventListener('click', function (e) {
      // don't steal focus if a clickable element inside was used
      if (e.target && (e.target.tagName === 'A' || e.target.tagName === 'BUTTON')) return;
      var input = el.querySelector('.contact-input');
      if (input) input.focus();
    });
  });

  // Simple typewriter animation for the hero title. Reads the full text
  // from the 'data-text' attribute on the .hero-typed element and types
  // it out character-by-character. Falls back to static text if JS is off.
  (function runHeroType() {
    var el = document.querySelector('.hero-typed');
    if (!el) return;
    var full = el.getAttribute('data-text') || el.textContent || '';
    // helper: ensure we have a separate `.hero-text` element for the
    // typed characters and keep the cursor as its sibling so updates to
    // the text do not remove the cursor element.
    function ensureHeroText() {
      var ht = el.querySelector('.hero-text');
      if (!ht) {
        ht = document.createElement('span');
        ht.className = 'hero-text';
        // insert at start so cursor (appended later) sits after the text
        el.insertBefore(ht, el.firstChild);
      }
      return ht;
    }

    // helper: ensure a visible cursor element exists and return it
    function ensureCursor() {
      var cursor = el.querySelector('.hero-cursor');
      if (!cursor) {
        cursor = document.createElement('span');
        cursor.className = 'hero-cursor blink';
        el.appendChild(cursor);
      }
      return cursor;
    }

    // helper: blink cursor `count` times then remove it
    function blinkThenRemove(cursor, count, interval) {
      if (!cursor) return;
      var ticks = 0;
      // ensure blinking class is present
      cursor.classList.add('blink');
      var on = true;
      var handle = setInterval(function () {
        // toggle visibility
        on = !on;
        cursor.style.opacity = on ? '1' : '0';
        ticks++;
        if (ticks >= count * 2) {
          clearInterval(handle);
          // remove cursor element after a short pause so it doesn't vanish abruptly
          setTimeout(function () {
            if (cursor && cursor.parentNode) cursor.parentNode.removeChild(cursor);
          }, 80);
        }
      }, interval || 400);
    }

    // Rotating phrases support: if `data-phrases` contains one or more
    // newline-separated phrases, run a rotate->type->erase loop.
    var rawPhrases = el.getAttribute('data-phrases') || '';
    var phrases = rawPhrases.split(/\r?\n/).map(function(s){ return s.trim(); }).filter(function(s){ return !!s; });
    if (phrases.length > 0) {
      var speedAttrR = parseInt(el.getAttribute('data-speed'), 10);
      var startDelayAttrR = parseInt(el.getAttribute('data-start'), 10);
      var speedR = (!isNaN(speedAttrR) && speedAttrR > 0) ? speedAttrR : 40;
      var startDelayR = (!isNaN(startDelayAttrR) && startDelayAttrR >= 0) ? startDelayAttrR : 200;
      var pauseAfter = 1000;
      var eraseSpeed = Math.max(30, Math.floor(speedR / 2));
      var idx = 0;
      var typing = true;
      var char = 0;
      // ensure text container + cursor visible while typing
      var heroText = ensureHeroText();
      heroText.textContent = '';
      ensureCursor();
      function tick() {
        var current = phrases[idx];
        if (typing) {
          char++;
              var heroText = ensureHeroText();
              heroText.textContent = current.slice(0, char);
          if (char >= current.length) {
            typing = false;
            setTimeout(tick, pauseAfter);
            return;
          }
          setTimeout(tick, speedR);
        } else {
          char--;
          var heroText = ensureHeroText();
          heroText.textContent = current.slice(0, char);
          if (char <= 0) {
            idx = (idx + 1) % phrases.length;
            typing = true;
            setTimeout(tick, 200);
            return;
          }
          setTimeout(tick, eraseSpeed);
        }
      }
      setTimeout(tick, startDelayR);
      return; // rotator is handling typing; skip single-type fallback
    }
    // Allow per-page override via data-speed (ms per character) and data-start (ms delay before typing)
    var speedAttr = parseInt(el.getAttribute('data-speed'), 10);
    var startDelayAttr = parseInt(el.getAttribute('data-start'), 10);
    var speed = (!isNaN(speedAttr) && speedAttr > 0) ? speedAttr : 80; // default faster (2x)
    var startDelay = (!isNaN(startDelayAttr) && startDelayAttr >= 0) ? startDelayAttr : 200;
    var cursorDelay = 600; // ms to keep cursor after finishing

    // don't re-run if already typed
    if (el.dataset.typed === '1') return;

    // helper: ensure a visible cursor element exists and return it
    function ensureCursor() {
      var cursor = el.querySelector('.hero-cursor');
      if (!cursor) {
        cursor = document.createElement('span');
        cursor.className = 'hero-cursor blink';
        el.appendChild(cursor);
      }
      return cursor;
    }

    // helper: blink cursor `count` times then remove it
    function blinkThenRemove(cursor, count, interval) {
      if (!cursor) return;
      var ticks = 0;
      // ensure blinking class is present
      cursor.classList.add('blink');
      var on = true;
      var handle = setInterval(function () {
        // toggle visibility
        on = !on;
        cursor.style.opacity = on ? '1' : '0';
        ticks++;
        if (ticks >= count * 2) {
          clearInterval(handle);
          // remove cursor element after a short pause so it doesn't vanish abruptly
          setTimeout(function () {
            if (cursor && cursor.parentNode) cursor.parentNode.removeChild(cursor);
          }, 80);
        }
      }, interval || 400);
    }

    var heroText = ensureHeroText();
    heroText.textContent = '';
    // ensure cursor visible while typing
    ensureCursor();
    var i = 0;
    function step() {
      if (i <= full.length) {
        var heroText = ensureHeroText();
        heroText.textContent = full.slice(0, i);
        i++;
        setTimeout(step, speed);
      } else {
        // mark done so we don't re-run accidentally
        el.dataset.typed = '1';
        // create cursor if missing, then remove it after a short pause
        var cursor = ensureCursor();
        setTimeout(function () {
          try { if (cursor && cursor.parentNode) cursor.parentNode.removeChild(cursor); } catch (e) {}
        }, cursorDelay);
      }
    }
    // Start typing after optional small delay so it's noticeable on page load
    setTimeout(step, startDelay);
  })();

  // Evonove-like layered ridge/wireframe background using SVG (lighter and scalable)
  (function heroSvgMesh() {
    var svg = document.getElementById('hero-mesh-svg');
    if (!svg) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var w = 0, h = 0;
    var layers = 6;
    var points = 36;
    var paths = [];

    function setup() {
      w = svg.clientWidth || svg.offsetWidth || 900;
      h = svg.clientHeight || svg.offsetHeight || 260;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      svg.setAttribute('preserveAspectRatio', 'none');
      // clear any existing children
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      paths = [];
      for (var i = 0; i < layers; i++) {
        var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        var alpha = 0.06 + i * 0.02;
        p.setAttribute('stroke', 'rgba(255,255,255,' + alpha + ')');
        p.setAttribute('stroke-width', (1 + (layers - i) * 0.25).toFixed(2));
        p.setAttribute('fill', 'none');
        p.setAttribute('vector-effect', 'non-scaling-stroke');
        svg.appendChild(p);
        paths.push(p);
      }
    }

    function genPoints(t, seed, layer) {
      var pts = [];
      var phase = (t * 0.0009) * (1 + layer * 0.1) + seed;
      var baseY = h * 0.55 + layer * 26;
      for (var i = 0; i <= points; i++) {
        var x = (i / points) * w;
        var freq = 0.009 + layer * 0.002;
        // combine sines for a pseudo-noise ridge
        var y = baseY + Math.sin((i * freq * w) + phase) * (26 + layer * 10) + Math.sin((i * 0.18) + phase * 0.8) * (6 + layer * 3);
        pts.push({ x: x, y: y });
      }
      return pts;
    }

    function ptsToD(pts) {
      if (!pts || pts.length === 0) return '';
      var d = 'M ' + pts[0].x + ' ' + pts[0].y;
      for (var i = 1; i < pts.length; i++) {
        var prev = pts[i - 1];
        var cur = pts[i];
        var cx = (prev.x + cur.x) / 2;
        var cy = (prev.y + cur.y) / 2;
        d += ' Q ' + prev.x + ' ' + prev.y + ' ' + cx + ' ' + cy;
      }
      return d;
    }

    function draw(t) {
      var now = t || 0;
      for (var i = 0; i < paths.length; i++) {
        var seed = i * 7.13;
        var pts = genPoints(now, seed, i);
        var d = ptsToD(pts);
        paths[i].setAttribute('d', d);
        // small vertical parallax per layer
        var ty = -i * 6;
        paths[i].setAttribute('transform', 'translate(0,' + ty + ')');
      }
    }

    function loop(t) {
      if (reduce) {
        draw(0);
        return;
      }
      draw(t);
      requestAnimationFrame(loop);
    }

    // init
    setup();
    window.addEventListener('resize', function () { setup(); });
    requestAnimationFrame(loop);
  })();
});
